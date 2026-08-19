import { z } from 'zod';

/**
 * Form schema — only the customer-facing fields. The items and coupon are
 * added by the checkout page before POSTing to the API; they are validated
 * separately by `checkoutApiSchema` on the server.
 */
export const checkoutFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name is required')
    .max(100, 'Name is too long'),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number is required')
    .max(20, 'Phone number is too long')
    .regex(/^[+]?[\d\s-()]{7,20}$/, 'Enter a valid phone number'),
  city: z
    .string()
    .trim()
    .min(2, 'City is required')
    .max(100, 'City name is too long'),
  address: z
    .string()
    .trim()
    .min(5, 'Address is required')
    .max(500, 'Address is too long'),
});

export type CheckoutFormInput = z.infer<typeof checkoutFormSchema>;
// Backwards-compatible alias used by the existing checkout page.
export type CheckoutInput = CheckoutFormInput;

/**
 * Per-line server-side validation. Quantities are tightly bounded to prevent
 * abuse (e.g. sending quantity 1,000,000 or negative/zero values from a
 * tampered client). `z.coerce.number()` tolerates stringified quantities from
 * JSON while still producing a real number.
 */
export const checkoutItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required').max(64),
  quantity: z
    .coerce.number()
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .max(10, 'You can order at most 10 copies of a single book online'),
});

/**
 * Full API payload schema. The cart total and prices are NEVER trusted from
 * the client — the server re-reads every price from the database.
 */
export const checkoutApiSchema = checkoutFormSchema.extend({
  couponCode: z
    .string()
    .trim()
    .max(32)
    .regex(/^[A-Z0-9-]+$/, 'Invalid coupon code')
    .optional()
    .or(z.literal('')),
  items: z
    .array(checkoutItemSchema)
    .min(1, 'Your cart is empty')
    .max(20, 'You can check out at most 20 different items at once'),
});

export type CheckoutApiInput = z.infer<typeof checkoutApiSchema>;
export type CheckoutItemInput = z.infer<typeof checkoutItemSchema>;
