import { describe, expect, it } from "vitest"

import { fitCheckSchema } from "@/lib/validation/ai"

describe("fitCheckSchema", () => {
  it("accepts a normal request, with and without a saved vehicle", () => {
    expect(fitCheckSchema.safeParse({ productId: 17, question: "Will this fit my Swift?" }).success).toBe(true)
    expect(fitCheckSchema.safeParse({ productId: 17, question: "Will this fit my Swift?", vehicleId: 1 }).success).toBe(true)
  })
  it("trims the question and rejects short, long and missing ones", () => {
    expect(fitCheckSchema.parse({ productId: 1, question: "  ok?  " }).question).toBe("ok?")
    expect(fitCheckSchema.safeParse({ productId: 1, question: "  " }).success).toBe(false)
    expect(fitCheckSchema.safeParse({ productId: 1, question: "a".repeat(201) }).success).toBe(false)
    expect(fitCheckSchema.safeParse({ productId: 1 }).success).toBe(false)
  })
  it("rejects bad ids", () => {
    expect(fitCheckSchema.safeParse({ productId: 0, question: "Will it fit?" }).success).toBe(false)
    expect(fitCheckSchema.safeParse({ productId: "1", question: "Will it fit?" }).success).toBe(false)
    expect(fitCheckSchema.safeParse({ productId: 1, question: "Will it fit?", vehicleId: -2 }).success).toBe(false)
  })
})
