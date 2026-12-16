import { describe, expect, it } from "vitest"

import { INSTALLATION_FEE, bundleSaving, cartSubtotal, orderTotal, setSaving } from "@/lib/pricing"

describe("cartSubtotal", () => {
  it("is 0 for an empty cart", () => {
    expect(cartSubtotal([])).toBe(0)
  })
  it("adds price x quantity for every line", () => {
    expect(
      cartSubtotal([
        { price: 1199, quantity: 1 },
        { price: 1499, quantity: 2 },
      ]),
    ).toBe(4197)
  })
})

describe("orderTotal", () => {
  it("equals the subtotal when there is no discount or installation", () => {
    expect(orderTotal({ subtotal: 4197 })).toBe(4197)
  })
  it("subtracts the discount and adds the installation fee", () => {
    expect(orderTotal({ subtotal: 4197, discount: 448, installationFee: INSTALLATION_FEE })).toBe(4048)
  })
  it("never goes below zero", () => {
    expect(orderTotal({ subtotal: 100, discount: 500 })).toBe(0)
  })
})

describe("bundleSaving", () => {
  // Three parts of 1,500 + 1,200 + 1,200 = 3,900 sold as a set for 3,000: saving 900.
  const starter = {
    id: 1,
    price: 3000,
    quantity: 1,
    items: [
      { productId: 1, price: 1500, quantity: 1 },
      { productId: 17, price: 1200, quantity: 1 },
      { productId: 27, price: 1200, quantity: 1 },
    ],
  }
  const cartWith = (...ids: number[]) => new Map(ids.map((id) => [id, 1]))

  it("is the item total minus the bundle price when the cart holds every item", () => {
    expect(setSaving(starter)).toBe(900)
    expect(bundleSaving([starter], cartWith(1, 17, 27))).toEqual({ total: 900, bundles: [{ bundleId: 1, sets: 1, saving: 900 }] })
  })
  it("is 0 when an item is missing from the cart, and returns when it is added back", () => {
    expect(bundleSaving([starter], cartWith(1, 17)).total).toBe(0)
    expect(bundleSaving([starter], cartWith(1, 17, 27)).total).toBe(900)
  })
  it("doubles for two sets and counts only the complete sets", () => {
    const two = { ...starter, quantity: 2 }
    expect(bundleSaving([two], new Map([[1, 2], [17, 2], [27, 2]])).total).toBe(1800)
    expect(bundleSaving([two], new Map([[1, 2], [17, 2], [27, 1]]))).toEqual({ total: 900, bundles: [{ bundleId: 1, sets: 1, saving: 900 }] })
  })
  it("never counts more sets than the shopper added, even with extra units in the cart", () => {
    expect(bundleSaving([starter], new Map([[1, 5], [17, 5], [27, 5]])).total).toBe(900)
  })
  it("handles items with a quantity above 1", () => {
    const pair = { id: 2, price: 1000, quantity: 1, items: [{ productId: 9, price: 600, quantity: 2 }] }
    expect(bundleSaving([pair], new Map([[9, 1]])).total).toBe(0)
    expect(bundleSaving([pair], new Map([[9, 2]])).total).toBe(200)
  })
  it("does not let two bundles claim the same unit of a shared product", () => {
    const other = { id: 2, price: 2000, quantity: 1, items: [{ productId: 1, price: 1500, quantity: 1 }, { productId: 99, price: 700, quantity: 1 }] }
    const result = bundleSaving([other, starter], new Map([[1, 1], [17, 1], [27, 1], [99, 1]]))
    // Bundle 1 (lower id) takes product 1 first; bundle 2 then has none left.
    expect(result.bundles).toEqual([
      { bundleId: 1, sets: 1, saving: 900 },
      { bundleId: 2, sets: 0, saving: 0 },
    ])
    expect(result.total).toBe(900)
  })
  it("clamps to 0 when the items now cost less than the bundle price, and ignores empty input", () => {
    expect(setSaving({ price: 5000, items: [{ productId: 1, price: 1000, quantity: 1 }] })).toBe(0)
    expect(bundleSaving([], new Map()).total).toBe(0)
    expect(bundleSaving([{ ...starter, items: [] }], new Map()).total).toBe(0)
  })
})
