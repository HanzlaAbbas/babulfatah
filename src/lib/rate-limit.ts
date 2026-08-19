// ─────────────────────────────────────────────────────────────────────────────
//  Lightweight in-memory rate limiter.
//
//  This works for single-instance Node/standalone servers. On serverless
//  platforms (Vercel) each lambda instance has its own memory, so the limit
//  is applied per-instance — it still blunts the worst abuse but is not a
//  global guarantee. When traffic warrants, swap the `Map` backend for an
//  Upstash Redis (`INCR` + `EXPIRE`) implementation behind the same
//  `rateLimit` signature.
// ─────────────────────────────────────────────────────────────────────────────

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitEntry>();

// Periodically sweep stale entries so the map cannot grow unbounded.
if (typeof globalThis !== 'undefined') {
  const sweep = () => {
    const now = Date.now();
    for (const [key, entry] of buckets) {
      if (now > entry.resetAt) buckets.delete(key);
    }
  };
  // Run every 5 minutes.
  setInterval(sweep, 5 * 60 * 1000).unref?.();
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
}

export interface RateLimitOptions {
  /** Unique bucket key, e.g. `checkout:${ip}`. */
  key: string;
  /** Max requests allowed within the window. */
  max: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export function rateLimit({ key, max, windowMs }: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || now > existing.resetAt) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { ok: true, remaining: Math.max(0, max - 1), resetAt };
  }

  if (existing.count >= max) {
    return { ok: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return { ok: true, remaining: Math.max(0, max - existing.count), resetAt: existing.resetAt };
}

/** Extract a best-effort client IP from request headers. */
export function getClientIp(request: Request): string {
  const headers = request.headers;
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}

/**
 * Validate that the request originates from an allowed origin. Helps mitigate
 * CSRF on state-changing POST routes that don't require a session cookie.
 * Returns true for same-origin requests; callers should decide how to handle
 * a false result (recommend 403 for mutating actions).
 */
export function isAllowedOrigin(request: Request): boolean {
  const allowed = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  // Always allow the configured production origins plus localhost in dev.
  allowed.push('https://www.babulfatah.com', 'https://babulfatah.com');
  if (process.env.NODE_ENV !== 'production') {
    allowed.push('http://localhost:3000');
  }

  const origin = request.headers.get('origin');
  // Same-origin form submissions omit Origin; those are allowed.
  if (!origin) return true;
  return allowed.includes(origin);
}
