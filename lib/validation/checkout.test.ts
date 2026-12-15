import { describe, expect, it } from "vitest"

import { checkoutSchema } from "@/lib/validation/checkout"
import { cardNumberError, cvvError, expiryError, upiError } from "@/lib/validation/payment"

const valid = {
  name: "Rohan Mehta",
  phone: "9876543210",
  address: "12 MG Road",
  city: "Pune",
  pincode: "411001",
  paymentMethod: "card",
}

describe("checkoutSchema", () => {
  it("accepts a valid request", () => {
    expect(checkoutSchema.safeParse(valid).success).toBe(true)
  })
  it.each([
    ["phone with 9 digits", { phone: "987654321" }, "phone"],
    ["phone with letters", { phone: "98765abcde" }, "phone"],
    ["pincode with 5 digits", { pincode: "41100" }, "pincode"],
    ["name of 1 character", { name: "R" }, "name"],
    ["address of 2 characters", { address: "MG" }, "address"],
    ["city of 1 character", { city: "P" }, "city"],
    ["unknown payment method", { paymentMethod: "cash" }, "paymentMethod"],
  ])("rejects %s", (_name, change, field) => {
    const result = checkoutSchema.safeParse({ ...valid, ...change })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0].path[0]).toBe(field)
  })
  it("drops fields the browser must not send (price, total, items, card)", () => {
    const result = checkoutSchema.parse({ ...valid, total: 1, price: 1, items: [], cardNumber: "4111111111111111" })
    expect(result).not.toHaveProperty("total")
    expect(result).not.toHaveProperty("price")
    expect(result).not.toHaveProperty("items")
    expect(result).not.toHaveProperty("cardNumber")
  })
})

describe("demo payment rules (browser only)", () => {
  const now = new Date(2026, 11, 16)
  it("card number needs 16 digits (spaces allowed)", () => {
    expect(cardNumberError("4111 1111 1111 1111")).toBeNull()
    expect(cardNumberError("4111 1111")).not.toBeNull()
    expect(cardNumberError("4111 1111 1111 111a")).not.toBeNull()
  })
  it("expiry must be MM/YY and not in the past", () => {
    expect(expiryError("12/26", now)).toBeNull() // valid through the end of December 2026
    expect(expiryError("11/26", now)).toBe("This card has expired")
    expect(expiryError("13/30", now)).toBe("Month must be 01 to 12")
    expect(expiryError("1226", now)).toBe("Use the format MM/YY")
  })
  it("CVV is 3 digits", () => {
    expect(cvvError("123")).toBeNull()
    expect(cvvError("12")).not.toBeNull()
  })
  it("UPI id looks like name@bank", () => {
    expect(upiError("rohan@okbank")).toBeNull()
    expect(upiError("rohan")).not.toBeNull()
  })
})
