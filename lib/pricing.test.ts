import { describe, expect, it } from "vitest"

import { cartSubtotal } from "@/lib/pricing"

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
