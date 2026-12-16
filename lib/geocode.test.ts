import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

type Geocode = typeof import("@/lib/geocode")
let g: Geocode

const reply = (address: Record<string, string>) => new Response(JSON.stringify({ address }), { status: 200 })

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules() // fresh cache and queue for every test
  g = await import("@/lib/geocode")
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("parseNominatim", () => {
  it("takes the first available place name", () => {
    expect(g.parseNominatim({ address: { city: "Mumbai", suburb: "Colaba", postcode: "400001" } })).toEqual({ city: "Mumbai", pincode: "400001" })
    expect(g.parseNominatim({ address: { town: "Lonavala", county: "Pune" } })).toEqual({ city: "Lonavala" })
    expect(g.parseNominatim({ address: { suburb: "Connaught Place", state_district: "New Delhi" } })).toEqual({ city: "Connaught Place" })
    expect(g.parseNominatim({ address: { state_district: "New Delhi" } })).toEqual({ city: "New Delhi" })
  })
  it("keeps only a real 6-digit pincode (spaces removed, first of a list)", () => {
    expect(g.parseNominatim({ address: { postcode: "110 001" } })).toEqual({ pincode: "110001" })
    expect(g.parseNominatim({ address: { postcode: "110001;110002" } })).toEqual({ pincode: "110001" })
    for (const postcode of ["SW1A 1AA", "1234", "12345678", "abc123"]) expect(g.parseNominatim({ address: { postcode } })).toEqual({})
  })
  it("returns nothing for empty or odd answers", () => {
    for (const json of [null, undefined, {}, { error: "Unable to geocode" }, { address: null }, { address: { city: "  " } }, "text", 5]) {
      expect(g.parseNominatim(json)).toEqual({})
    }
  })
})

describe("reverseGeocode", () => {
  it("sends only rounded coordinates and a generic User-Agent, and returns city and pincode", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply({ city: "New Delhi", postcode: "110001" }))
    vi.stubGlobal("fetch", fetchMock)
    const place = await g.reverseGeocode(28.631512, 77.216734)
    expect(place).toEqual({ city: "New Delhi", pincode: "110001" })

    const [url, init] = fetchMock.mock.calls[0]
    const params = new URL(String(url)).searchParams
    expect(new URL(String(url)).origin + new URL(String(url)).pathname).toBe("https://nominatim.openstreetmap.org/reverse")
    expect([...params.keys()].sort()).toEqual(["accept-language", "addressdetails", "format", "lat", "lon", "zoom"])
    expect(params.get("lat")).toBe("28.632")
    expect(params.get("lon")).toBe("77.217")
    expect(init.headers["User-Agent"]).toBe("GearGarage/1.0")
  })
  it("answers a repeat of the same place from the cache with no second outbound call", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => reply({ city: "Pune", postcode: "411001" }))
    vi.stubGlobal("fetch", fetchMock)
    await g.reverseGeocode(18.5204, 73.8567)
    await g.reverseGeocode(18.52041, 73.85669) // same place at 3 decimals
    expect(fetchMock).toHaveBeenCalledTimes(1)
    vi.setSystemTime(Date.now() + g.GEOCODE_CACHE_TTL_MS + 1)
    await vi.advanceTimersByTimeAsync(g.GEOCODE_MIN_GAP_MS)
    await g.reverseGeocode(18.5204, 73.8567)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
  it("spaces outbound calls at least 1.1 seconds apart", async () => {
    const times: number[] = []
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => {
      times.push(Date.now())
      return reply({ city: "X", postcode: "123456" })
    }))
    const calls = Promise.all([g.reverseGeocode(10, 10), g.reverseGeocode(20, 20), g.reverseGeocode(30, 30)])
    await vi.advanceTimersByTimeAsync(5000)
    await calls
    expect(times).toHaveLength(3)
    expect(times[1] - times[0]).toBeGreaterThanOrEqual(g.GEOCODE_MIN_GAP_MS)
    expect(times[2] - times[1]).toBeGreaterThanOrEqual(g.GEOCODE_MIN_GAP_MS)
  })
  it("turns away callers when too many are already waiting", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => reply({ city: "X" })))
    const calls = Array.from({ length: 8 }, (_, i) => g.reverseGeocode(i + 1, i + 1).then(() => "ok", (e) => e.kind))
    await vi.advanceTimersByTimeAsync(20_000)
    const results = await Promise.all(calls)
    expect(results.filter((r) => r === "busy").length).toBeGreaterThan(0)
    expect(results.filter((r) => r === "ok").length).toBeGreaterThan(0)
  })
  it("reports not-found for the sea and remembers it", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Unable to geocode" }), { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    await expect(g.reverseGeocode(0, 0)).rejects.toMatchObject({ kind: "not-found" })
    await expect(g.reverseGeocode(0, 0)).rejects.toMatchObject({ kind: "not-found" })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it("maps HTTP errors, timeouts, network errors and bad JSON to failures that are not cached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 503 })))
    await expect(g.reverseGeocode(1, 1)).rejects.toMatchObject({ kind: "http" })
    await vi.advanceTimersByTimeAsync(g.GEOCODE_MIN_GAP_MS)
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Object.assign(new Error("t"), { name: "TimeoutError" })))
    await expect(g.reverseGeocode(1, 1)).rejects.toMatchObject({ kind: "timeout" })
    await vi.advanceTimersByTimeAsync(g.GEOCODE_MIN_GAP_MS)
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))
    await expect(g.reverseGeocode(1, 1)).rejects.toMatchObject({ kind: "network" })
    await vi.advanceTimersByTimeAsync(g.GEOCODE_MIN_GAP_MS)
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 200 })))
    await expect(g.reverseGeocode(1, 1)).rejects.toMatchObject({ kind: "bad-output" })
    await vi.advanceTimersByTimeAsync(g.GEOCODE_MIN_GAP_MS)
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply({ city: "Recovered", postcode: "123456" })))
    await expect(g.reverseGeocode(1, 1)).resolves.toEqual({ city: "Recovered", pincode: "123456" })
  })
})
