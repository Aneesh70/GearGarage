import { describe, expect, it } from "vitest"

import { stockStatus } from "@/lib/stock"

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
