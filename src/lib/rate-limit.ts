import { NextResponse } from "next/server";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitBucket>();
let lastPruneAt = Date.now();

function pruneExpired(now: number) {
  if (now - lastPruneAt < 60_000 && store.size < 5000) return;
  lastPruneAt = now;
  for (const [k, v] of store.entries()) {
    if (v.resetAt <= now) store.delete(k);
  }
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff && xff.trim()) return xff.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp && realIp.trim()) return realIp.trim();
  return "unknown";
}

/**
 * In-memory fixed-window rate limiter per (scope + IP).
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export function enforceRateLimit(
  request: Request,
  scope: string,
  opts: { limit: number; windowMs: number; message?: string }
): NextResponse | null {
  const now = Date.now();
  pruneExpired(now);

  const ip = getClientIp(request);
  const key = `${scope}:${ip}`;
  const bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + opts.windowMs });
    return null;
  }

  bucket.count += 1;
  if (bucket.count > opts.limit) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return NextResponse.json(
      {
        error:
          opts.message ||
          `Terlalu banyak percobaan. Silakan coba lagi dalam ${retryAfterSec} detik.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
        },
      }
    );
  }

  return null;
}
