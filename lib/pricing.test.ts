import { describe, expect, it } from "vitest"

import { INSTALLATION_FEE, cartSubtotal, orderTotal } from "@/lib/pricing"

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
