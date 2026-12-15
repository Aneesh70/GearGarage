import { describe, expect, it, vi } from "vitest"

// fit.ts imports the database client; these tests only use the pure functions.
vi.mock("@/lib/db", () => ({ db: {} }))

import { bundleFitState, fitState, fitsOnlyWhere } from "@/lib/fit"

const SWIFT = 1
const fitSet = new Set([10, 11]) // 10 universal, 11 linked to the Swift; 12 is linked elsewhere

describe("fitState", () => {
  it.each([
    ["a product in the fit set fits", 10, SWIFT, "fits"],
    ["a linked product fits", 11, SWIFT, "fits"],
    ["a product outside the fit set does not fit", 12, SWIFT, "no-fit"],
    ["no vehicle means unknown, even for a fitting product", 10, null, "unknown"],
    ["no vehicle means unknown for a non-fitting product", 12, null, "unknown"],
  ] as const)("%s", (_name, productId, vehicleId, expected) => {
    expect(fitState(productId, fitSet, vehicleId)).toBe(expected)
  })
})

describe("bundleFitState", () => {
  it("fits when every item fits", () => {
    expect(bundleFitState([10, 11], fitSet, SWIFT)).toBe("fits")
  })
  it("does not fit when one item does not", () => {
    expect(bundleFitState([10, 12], fitSet, SWIFT)).toBe("no-fit")
  })
  it("is unknown with no vehicle", () => {
    expect(bundleFitState([10, 11], fitSet, null)).toBe("unknown")
  })
})

describe("fitsOnlyWhere", () => {
  it("matches universal products or a fit row for the vehicle", () => {
    expect(fitsOnlyWhere(7)).toEqual({ OR: [{ isUniversal: true }, { fits: { some: { vehicleId: 7 } } }] })
  })
})
