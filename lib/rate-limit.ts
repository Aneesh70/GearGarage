import { ApiError } from "@/lib/api/errors"

// A basic per-IP brake. The counters live in memory, so they reset on a cold start and are
// not shared between serverless instances: this slows abuse down, it does not guarantee a limit.
const WINDOW_MS = 60_000
export const LOGIN_LIMIT = 10
export const SIGNUP_LIMIT = 5
export const VEHICLE_CHOICE_LIMIT = 30
export const CHECKOUT_LIMIT = 10
export const ADMIN_WRITE_LIMIT = 60
export const AI_LIMIT = 10
export const REVIEW_LIMIT = 5
export const GEOCODE_LIMIT = 6
export const NOTIFY_LIMIT = 10
export const COUPON_LIMIT = 10
export const WISHLIST_LIMIT = 30

const hits = new Map<string, number[]>()

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown"
}

// Throws a 429 when `key` from this IP has been used more than `limit` times in the last minute.
export function rateLimit(request: Request, key: string, limit: number): void {
  const now = Date.now()
  const id = `${key}:${clientIp(request)}`
  const recent = (hits.get(id) ?? []).filter((time) => now - time < WINDOW_MS)

  if (recent.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((WINDOW_MS - (now - recent[0])) / 1000))
    hits.set(id, recent)
    throw new ApiError("RATE_LIMITED", "Too many attempts. Please wait a minute and try again.", {
      headers: { "Retry-After": String(retryAfter) },
    })
  }

  recent.push(now)
  hits.set(id, recent)

  // Drop idle entries so the map cannot grow without bound.
  if (hits.size > 5000) {
    for (const [k, times] of hits) {
      if (times.every((time) => now - time >= WINDOW_MS)) hits.delete(k)
    }
  }
}
