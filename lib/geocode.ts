import "server-only"

// Reverse geocoding for "Use my location" (S-6), through OpenStreetMap Nominatim. Its usage policy
// asks for at most one request a second, a real User-Agent and no bulk use, so calls are spaced,
// cached and time-limited here. Only rounded coordinates leave the server: no user id, name, email
// or address. Coordinates are never stored or logged.

export type Place = { city?: string; pincode?: string }
export type GeocodeFailure = "timeout" | "network" | "http" | "bad-output" | "busy" | "not-found"

export class GeocodeError extends Error {
  readonly kind: GeocodeFailure
  constructor(kind: GeocodeFailure) {
    super(`Geocoding failed: ${kind}`)
    this.kind = kind
  }
}

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse"
// Generic client name, as in docs/design/05 section 10 (no personal contact details).
export const GEOCODE_USER_AGENT = "GearGarage/1.0"
export const GEOCODE_TIMEOUT_MS = 5_000
// A little over one second between calls, because the policy is "at most 1 per second".
export const GEOCODE_MIN_GAP_MS = 1_100
export const GEOCODE_CACHE_TTL_MS = 10 * 60_000
const CACHE_MAX_ENTRIES = 500
// More waiting callers than this are turned away instead of queuing for ages.
const MAX_QUEUE = 4
// 3 decimals is about 100 m: enough for a city and a pincode, and kinder to privacy.
const COORDINATE_DECIMALS = 3

const CITY_KEYS = ["city", "town", "village", "suburb", "county", "state_district"] as const

// Reads the Nominatim answer. The pincode counts only if it is a real 6-digit Indian pincode.
export function parseNominatim(json: unknown): Place {
  const address = (json as { address?: Record<string, unknown> } | null)?.address
  if (!address || typeof address !== "object") return {}

  let city: string | undefined
  for (const key of CITY_KEYS) {
    const value = address[key]
    if (typeof value === "string" && value.trim() !== "") {
      city = value.trim()
      break
    }
  }

  let pincode: string | undefined
  if (typeof address.postcode === "string") {
    const candidate = address.postcode.split(";")[0].replace(/\s+/g, "")
    if (/^\d{6}$/.test(candidate)) pincode = candidate
  }
  return { ...(city && { city }), ...(pincode && { pincode }) }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

let lastCallAt = 0
let waiting = 0
let queue: Promise<unknown> = Promise.resolve()

// Runs `task` after every earlier call, at least GEOCODE_MIN_GAP_MS after the previous outbound request.
function spaced<T>(task: () => Promise<T>): Promise<T> {
  if (waiting >= MAX_QUEUE) return Promise.reject(new GeocodeError("busy"))
  waiting += 1
  const run = queue.then(async () => {
    try {
      const wait = lastCallAt + GEOCODE_MIN_GAP_MS - Date.now()
      if (wait > 0) await sleep(wait)
      lastCallAt = Date.now()
      return await task()
    } finally {
      waiting -= 1
    }
  })
  queue = run.catch(() => undefined)
  return run
}

const cache = new Map<string, { at: number; place: Place | null }>()

async function ask(lat: string, lon: string): Promise<Place | null> {
  const url = new URL(NOMINATIM_URL)
  url.search = new URLSearchParams({ format: "jsonv2", lat, lon, addressdetails: "1", zoom: "14", "accept-language": "en" }).toString()

  let response: Response
  try {
    response = await fetch(url, {
      headers: { "User-Agent": GEOCODE_USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(GEOCODE_TIMEOUT_MS),
    })
  } catch (error) {
    throw new GeocodeError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network")
  }
  if (!response.ok) throw new GeocodeError("http")
  let json: unknown
  try {
    json = await response.json()
  } catch {
    throw new GeocodeError("bad-output")
  }
  const place = parseNominatim(json)
  return place.city || place.pincode ? place : null
}

// The city and pincode for a position, or a GeocodeError. `not-found` means the service answered but
// there is no usable address there (for example in the sea).
export async function reverseGeocode(latitude: number, longitude: number): Promise<Place> {
  const lat = latitude.toFixed(COORDINATE_DECIMALS)
  const lon = longitude.toFixed(COORDINATE_DECIMALS)
  const key = `${lat},${lon}`

  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < GEOCODE_CACHE_TTL_MS) {
    if (hit.place === null) throw new GeocodeError("not-found")
    return hit.place
  }

  const place = await spaced(() => ask(lat, lon))
  if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string)
  cache.set(key, { at: Date.now(), place })
  if (place === null) throw new GeocodeError("not-found")
  return place
}
