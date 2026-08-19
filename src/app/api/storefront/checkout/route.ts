import { NextRequest, NextResponse } from 'next/server';
import type { Coupon, Product } from '@prisma/client';
import { db } from '@/lib/db';
import { checkoutApiSchema } from '@/lib/validations/checkout';
import { rateLimit, getClientIp, isAllowedOrigin } from '@/lib/rate-limit';

// ── Tunable limits ──────────────────────────────────────────────────────────
const MAX_PER_ITEM = 10; // mirrored in the zod schema
const MAX_UNIQUE_ITEMS = 20;
const RATE_LIMIT_MAX = Number(process.env.CHECKOUT_RATE_LIMIT_MAX ?? 10);
const RATE_LINDOW_MS = Number(process.env.CHECKOUT_RATE_LIMIT_WINDOW_MS ?? 60 * 60 * 1000); // 1 hour

// Order numbers look like BF-20260819-7F3K2 — date-stamped + short random.
function generateOrderNumber(): string {
  const date = new Date();
  const ymd = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(
    date.getUTCDate()
  ).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return `BF-${ymd}-${suffix}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function POST(request: NextRequest) {
  // ── 1. CSRF / origin check ──────────────────────────────────────────────
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: 'Request origin not allowed' },
      { status: 403 }
    );
  }

  // ── 2. Per-IP rate limit (blunts order-spam / inventory-exhaustion bots) ─
  const ip = getClientIp(request);
  const limit = rateLimit({
    key: `checkout:${ip}`,
    max: RATE_LIMIT_MAX,
    windowMs: RATE_LINDOW_MS,
  });
  if (!limit.ok) {
    const retryAfter = Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      {
        error: 'Too many orders from this location. Please try again later or contact us on WhatsApp.',
        retryAfter,
      },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // ── 3. Validate the body with zod (bounds all quantities and fields) ────
  const parsed = checkoutApiSchema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? 'Invalid checkout data',
        field: firstIssue?.path?.join('.'),
      },
      { status: 400 }
    );
  }

  const { fullName, phone, city, address, items, couponCode } = parsed.data;

  // Defence in depth: enforce item counts even if the schema is loosened later.
  if (items.length === 0 || items.length > MAX_UNIQUE_ITEMS) {
    return NextResponse.json({ error: 'Invalid number of items' }, { status: 400 });
  }
  for (const item of items) {
    if (item.quantity < 1 || item.quantity > MAX_PER_ITEM) {
      return NextResponse.json(
        { error: `Invalid quantity for product ${item.productId}` },
        { status: 400 }
      );
    }
  }

  // Aggregate duplicate productIds (a tampered client could send the same
  // product twice to slip past the per-line max).
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  for (const [, qty] of quantities) {
    if (qty > MAX_PER_ITEM) {
      return NextResponse.json(
        { error: `You can order at most ${MAX_PER_ITEM} copies of a single book online` },
        { status: 400 }
      );
    }
  }

  try {
    // ── 4. Transaction: lock products, validate stock & coupon, create order ─
    // The whole order is placed inside a serializable-ish transaction. We lock
    // the relevant product rows with SELECT ... FOR UPDATE so concurrent
    // checkouts cannot oversell the last copy, and we lock the coupon row to
    // prevent double-redemption.
    const result = await db.$transaction(async (tx) => {
      const productIds = [...quantities.keys()];

      // Lock and fetch the products in a deterministic order to avoid deadlocks.
      const lockedProducts: (Product & { _count?: unknown })[] = await tx.$queryRaw<
        Product[]
      >`SELECT * FROM "Product" WHERE id = ANY(${productIds}::text[]) FOR UPDATE`;

      if (lockedProducts.length !== productIds.length) {
        const found = new Set(lockedProducts.map((p) => p.id));
        const missing = productIds.filter((id) => !found.has(id));
        throw Object.assign(new Error(`Product not found: ${missing[0]}`), {
          status: 400,
          field: 'items',
        });
      }

      const productMap = new Map(lockedProducts.map((p) => [p.id, p]));

      // Validate stock and compute totals from SERVER-trusted prices only.
      let subtotal = 0;
      const orderItemsData: { productId: string; quantity: number; price: number }[] = [];

      for (const [productId, quantity] of quantities) {
        const product = productMap.get(productId)!;

        if (product.stock < quantity) {
          throw Object.assign(
            new Error(
              `Insufficient stock for "${product.title}". Only ${product.stock} available.`
            ),
            { status: 400, field: 'items' }
          );
        }

        const price = Number(product.price);
        if (!Number.isFinite(price) || price < 0) {
          throw Object.assign(new Error(`Invalid price for "${product.title}"`), {
            status: 400,
          });
        }

        subtotal = round2(subtotal + round2(price * quantity));
        orderItemsData.push({ productId, quantity, price });
      }

      if (subtotal <= 0) {
        throw Object.assign(new Error('Invalid order total'), { status: 400 });
      }

      // ── Coupon validation (with row lock to prevent double-spend) ────────
      let coupon: Coupon | null = null;
      let discountPercent = 0;
      let discountAmount = 0;

      const normalizedCoupon = couponCode?.trim().toUpperCase();
      if (normalizedCoupon) {
        const lockedCoupons = await tx.$queryRaw<Coupon[]>`
          SELECT * FROM "Coupon" WHERE code = ${normalizedCoupon} FOR UPDATE
        `;
        coupon = lockedCoupons[0] ?? null;

        if (!coupon) {
          throw Object.assign(new Error('Invalid coupon code'), {
            status: 400,
            field: 'couponCode',
          });
        }
        if (coupon.used) {
          throw Object.assign(new Error('This coupon has already been used'), {
            status: 400,
            field: 'couponCode',
          });
        }
        if (coupon.type !== 'PERCENTAGE' && coupon.type !== 'FIXED') {
          throw Object.assign(new Error('Coupon configuration error'), { status: 400 });
        }

        if (coupon.type === 'PERCENTAGE') {
          discountPercent = Number(coupon.value);
          discountAmount = round2((subtotal * discountPercent) / 100);
        } else {
          discountAmount = round2(Math.min(Number(coupon.value), subtotal));
        }
      }

      const totalAmount = Math.max(0, round2(subtotal - discountAmount));

      // ── Generate a unique, collision-resistant order number ──────────────
      let orderNumber = generateOrderNumber();
      let attempts = 0;
      while (attempts < 5) {
        const existing = await tx.order.findFirst({
          where: { id: orderNumber },
          select: { id: true },
        });
        if (!existing) break;
        orderNumber = generateOrderNumber();
        attempts++;
      }

      // ── Create the order ─────────────────────────────────────────────────
      const order = await tx.order.create({
        data: {
          id: orderNumber,
          customerName: fullName,
          status: 'PENDING',
          totalAmount,
          shippingCity: city,
          shippingAddress: address,
          contactPhone: phone,
          items: {
            create: orderItemsData.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
            })),
          },
        },
      });

      // ── Deduct stock (row-locked above, so this is race-safe) ────────────
      for (const item of orderItemsData) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      // ── Mark coupon used (row-locked above) ──────────────────────────────
      if (coupon) {
        await tx.coupon.update({
          where: { code: coupon.code },
          data: { used: true, usedAt: new Date() },
        });
      }

      return {
        order,
        orderNumber,
        subtotal,
        discountAmount,
        totalAmount,
      };
    });

    return NextResponse.json({
      success: true,
      orderId: result.order.id,
      orderNumber: result.orderNumber,
      subtotal: result.subtotal,
      discountApplied: result.discountAmount > 0,
      discountAmount: result.discountAmount,
      totalAmount: result.totalAmount,
      message: 'Order placed successfully',
    });
  } catch (error) {
    // Controlled errors (validation/stock) carry a .status we set above.
    const controlled = error as { status?: number; field?: string; message?: string };
    if (controlled?.status && controlled.status >= 400 && controlled.status < 500) {
      return NextResponse.json(
        { error: controlled.message ?? 'Could not place order', field: controlled.field },
        { status: controlled.status }
      );
    }

    console.error('Checkout error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: 'Internal server error. Please try again or message us on WhatsApp.' },
      { status: 500 }
    );
  }
}
