import { describe, expect, it } from "vitest"

import { geocodeQuerySchema } from "@/lib/validation/geocode"

describe("geocodeQuerySchema", () => {
  it("accepts plain decimals and turns them into numbers", () => {
    expect(geocodeQuerySchema.parse({ lat: "28.6315", lon: "77.2167" })).toEqual({ lat: 28.6315, lon: 77.2167 })
    expect(geocodeQuerySchema.parse({ lat: "-33.86", lon: "-151" })).toEqual({ lat: -33.86, lon: -151 })
    expect(geocodeQuerySchema.parse({ lat: "90", lon: "180" })).toEqual({ lat: 90, lon: 180 })
  })
  it.each([
    ["letters", { lat: "abc", lon: "77" }, "lat"],
    ["an exponent", { lat: "1e2", lon: "77" }, "lat"],
    ["an empty value", { lat: "", lon: "77" }, "lat"],
    ["a missing value", { lon: "77" }, "lat"],
    ["latitude above 90", { lat: "91", lon: "77" }, "lat"],
    ["longitude below -180", { lat: "10", lon: "-181" }, "lon"],
    ["extra text", { lat: "10; drop table", lon: "77" }, "lat"],
    ["too many decimals", { lat: "10.12345678901", lon: "77" }, "lat"],
  ])("rejects %s", (_label, query, field) => {
    const result = geocodeQuerySchema.safeParse(query)
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0].path[0]).toBe(field)
  })
})
