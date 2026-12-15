import { describe, expect, it } from "vitest"

import { isValidImageUrl, productSchema, vehicleSchema } from "@/lib/validation/admin"

const valid = {
  name: "Test Cover",
  category: "covers",
  price: 999,
  stock: 5,
  imageUrl: "/products/p01.jpg",
  description: "A cover for testing the form.",
  isUniversal: false,
  isActive: true,
  vehicleIds: [1],
}

const messages = (input: unknown) => {
  const result = productSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((i) => i.message)
}

describe("productSchema (T-11)", () => {
  it("accepts a valid product", () => {
    expect(productSchema.safeParse(valid).success).toBe(true)
  })
  it("rejects a price of 0 or below", () => {
    expect(messages({ ...valid, price: 0 })).toContain("Price must be greater than 0")
    expect(messages({ ...valid, price: -5 })).toContain("Price must be greater than 0")
  })
  it("rejects a negative stock but allows 0", () => {
    expect(messages({ ...valid, stock: -1 })).toContain("Stock cannot be negative")
    expect(productSchema.safeParse({ ...valid, stock: 0 }).success).toBe(true)
  })
  it("rejects fractional prices and empty numbers", () => {
    expect(messages({ ...valid, price: 9.5 })).toContain("Price must be a whole number of rupees")
    expect(messages({ ...valid, price: Number.NaN })).toContain("Enter a price")
  })
  it("needs a vehicle unless the product is universal", () => {
    expect(messages({ ...valid, vehicleIds: [] })).toContain("Choose at least one vehicle, or mark the product as universal")
    expect(productSchema.safeParse({ ...valid, vehicleIds: [], isUniversal: true }).success).toBe(true)
  })
  it("rejects an unknown category and a missing name", () => {
    expect(messages({ ...valid, category: "wheels" })).toContain("Choose a category")
    expect(messages({ ...valid, name: " " })).toContain("Name must be 2 to 120 characters")
  })
})

describe("isValidImageUrl", () => {
  it("accepts our own paths and https addresses", () => {
    expect(isValidImageUrl("/products/p01.jpg")).toBe(true)
    expect(isValidImageUrl("https://example.com/a.jpg")).toBe(true)
  })
  it("rejects http, javascript, protocol-relative and traversal", () => {
    expect(isValidImageUrl("http://example.com/a.jpg")).toBe(false)
    expect(isValidImageUrl("javascript:alert(1)")).toBe(false)
    expect(isValidImageUrl("//evil.com/a.jpg")).toBe(false)
    expect(isValidImageUrl("/products/../secret")).toBe(false)
  })
})

describe("vehicleSchema", () => {
  it("accepts a normal vehicle and rejects a bad year or type", () => {
    expect(vehicleSchema.safeParse({ type: "car", brand: "Tata", model: "Nexon", year: 2023 }).success).toBe(true)
    expect(vehicleSchema.safeParse({ type: "car", brand: "Tata", model: "Nexon", year: 1900 }).success).toBe(false)
    expect(vehicleSchema.safeParse({ type: "truck", brand: "Tata", model: "Nexon", year: 2023 }).success).toBe(false)
  })
})
