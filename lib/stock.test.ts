import { describe, expect, it } from "vitest"

import { stockStatus, isOverStock } from "@/lib/stock"

describe("stockStatus", () => {
  it.each([
    [0, "out"],
    [1, "low"],
    [5, "low"],
    [6, "in"],
    [40, "in"],
  ] as const)("stock %i is %s", (stock, expected) => {
    expect(stockStatus(stock)).toBe(expected)
  })
})

describe("isOverStock", () => {
  it("is true only for a buyable line that asks for more than is left", () => {
    expect(isOverStock({ available: true, quantity: 2, stock: 1 })).toBe(true)
    expect(isOverStock({ available: true, quantity: 1, stock: 1 })).toBe(false)
    expect(isOverStock({ available: false, quantity: 2, stock: 0 })).toBe(false) // sold out has its own notice
  })
})
