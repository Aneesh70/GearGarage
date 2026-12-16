import { describe, expect, it } from "vitest"

import { reviewSchema } from "@/lib/validation/reviews"

describe("reviewSchema", () => {
  it("accepts ratings 1 to 5 and trims the text", () => {
    for (const rating of [1, 3, 5]) expect(reviewSchema.safeParse({ rating, text: "Fits my car well." }).success).toBe(true)
    expect(reviewSchema.parse({ rating: 4, text: "   Good quality mat.   " }).text).toBe("Good quality mat.")
  })
  it("rejects bad ratings", () => {
    for (const rating of [0, 6, 2.5, -1, "4", null]) expect(reviewSchema.safeParse({ rating, text: "Fits my car well." }).success).toBe(false)
    expect(reviewSchema.safeParse({ text: "Fits my car well." }).success).toBe(false)
  })
  it("rejects short, empty and long text", () => {
    expect(reviewSchema.safeParse({ rating: 5, text: "Nice" }).success).toBe(false)
    expect(reviewSchema.safeParse({ rating: 5, text: "          " }).success).toBe(false)
    expect(reviewSchema.safeParse({ rating: 5, text: "a".repeat(501) }).success).toBe(false)
    expect(reviewSchema.safeParse({ rating: 5, text: "a".repeat(500) }).success).toBe(true)
  })
})
