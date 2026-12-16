import { describe, expect, it } from "vitest"

import { topSellers } from "@/lib/dashboard-ranking"

const line = (productId: number, quantity: number, priceAtPurchase = 100) => ({ productId, quantity, priceAtPurchase })

describe("topSellers", () => {
  it("adds up a product across orders and counts money at the price paid then", () => {
    expect(topSellers([line(1, 2, 100), line(1, 3, 120)])).toEqual([{ productId: 1, units: 5, revenue: 560 }])
  })
  it("ranks by units, then money, then id", () => {
    const result = topSellers([line(4, 1, 100), line(3, 1, 100), line(2, 1, 900), line(1, 7, 1)])
    expect(result.map((row) => row.productId)).toEqual([1, 2, 3, 4])
  })
  it("keeps only the top five", () => {
    const lines = Array.from({ length: 8 }, (_, i) => line(i + 1, i + 1))
    expect(topSellers(lines).map((row) => row.productId)).toEqual([8, 7, 6, 5, 4])
  })
  it("is empty when nothing was sold", () => {
    expect(topSellers([])).toEqual([])
  })
})
