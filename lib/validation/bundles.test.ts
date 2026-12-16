import { describe, expect, it } from "vitest"

import { bundleSchema, cartBundleSchema } from "@/lib/validation/bundles"

const valid = { name: "Swift Starter Pack", price: 2999, items: [{ productId: 1, quantity: 1 }, { productId: 17, quantity: 2 }] }

describe("bundleSchema", () => {
  it("accepts a valid bundle and defaults isActive to true", () => {
    const parsed = bundleSchema.parse(valid)
    expect(parsed.isActive).toBe(true)
  })
  it.each([
    ["one item", { items: [{ productId: 1, quantity: 1 }] }, "items"],
    ["seven items", { items: Array.from({ length: 7 }, (_, i) => ({ productId: i + 1, quantity: 1 })) }, "items"],
    ["a duplicate product", { items: [{ productId: 1, quantity: 1 }, { productId: 1, quantity: 2 }] }, "items"],
    ["quantity 0", { items: [{ productId: 1, quantity: 0 }, { productId: 2, quantity: 1 }] }, "items"],
    ["quantity 6", { items: [{ productId: 1, quantity: 6 }, { productId: 2, quantity: 1 }] }, "items"],
    ["price 0", { price: 0 }, "price"],
    ["a fractional price", { price: 99.5 }, "price"],
    ["a string price", { price: "2999" }, "price"],
    ["a one-letter name", { name: "A" }, "name"],
  ])("rejects %s", (_label, change, field) => {
    const result = bundleSchema.safeParse({ ...valid, ...change })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0].path[0]).toBe(field)
  })
})

describe("cartBundleSchema", () => {
  it("needs a positive whole bundle id", () => {
    expect(cartBundleSchema.safeParse({ bundleId: 3 }).success).toBe(true)
    for (const bundleId of [0, -1, 1.5, "3", undefined]) expect(cartBundleSchema.safeParse({ bundleId }).success).toBe(false)
  })
})
