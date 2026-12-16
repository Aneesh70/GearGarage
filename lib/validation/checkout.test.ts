import { describe, expect, it } from "vitest"

import { checkoutSchema, INSTALL_MAX_DAYS_AHEAD, installDateError } from "@/lib/validation/checkout"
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

describe("installDateError (today is the Indian day)", () => {
  // 18 Dec 2026, 12:00 in India (06:30 UTC).
  const noon = new Date("2026-12-18T06:30:00Z")
  const on = (installDate?: string) => installDateError({ installation: true, installDate }, noon)

  it("needs no date when installation is not chosen, whatever was sent", () => {
    expect(installDateError({ installation: false, installDate: "2020-01-01" }, noon)).toBeNull()
    expect(installDateError({ installDate: "garbage" }, noon)).toBeNull()
  })
  it("accepts today, tomorrow and the last allowed day", () => {
    expect(on("2026-12-18")).toBeNull()
    expect(on("2026-12-19")).toBeNull()
    expect(on("2027-03-18")).toBeNull() // 90 days after 18 Dec 2026
  })
  it("rejects yesterday and the day after the last allowed day", () => {
    expect(on("2026-12-17")).toMatch(/past/)
    expect(on("2027-03-19")).toMatch(new RegExp(String(INSTALL_MAX_DAYS_AHEAD)))
  })
  it("rejects a missing, empty, badly formatted or impossible date", () => {
    expect(on(undefined)).toMatch(/Choose an installation date/)
    expect(on("  ")).toMatch(/Choose an installation date/)
    for (const bad of ["22/12/2026", "2026-12-5", "2026-02-30", "2026-13-01", "tomorrow", "2026-12-19T10:00"]) {
      expect(on(bad)).toMatch(/valid date/)
    }
  })
  it("uses the Indian day around midnight, not the server's UTC day", () => {
    // 19:00 UTC on 18 Dec is already 00:30 on 19 Dec in India, so 18 Dec is now in the past.
    const justAfterIndianMidnight = new Date("2026-12-18T19:00:00Z")
    expect(installDateError({ installation: true, installDate: "2026-12-18" }, justAfterIndianMidnight)).toMatch(/past/)
    expect(installDateError({ installation: true, installDate: "2026-12-19" }, justAfterIndianMidnight)).toBeNull()
    // 18:00 UTC on 18 Dec is 23:30 on 18 Dec in India: 18 Dec is still today.
    expect(installDateError({ installation: true, installDate: "2026-12-18" }, new Date("2026-12-18T18:00:00Z"))).toBeNull()
  })
})

describe("checkoutSchema with installation", () => {
  const future = "2999-01-01"
  it("defaults installation to false and needs no date", () => {
    const parsed = checkoutSchema.parse(valid)
    expect(parsed.installation).toBe(false)
  })
  it("requires a valid date when installation is true and names the field", () => {
    const missing = checkoutSchema.safeParse({ ...valid, installation: true })
    expect(missing.success).toBe(false)
    if (!missing.success) expect(missing.error.issues[0].path[0]).toBe("installDate")
    const tooFar = checkoutSchema.safeParse({ ...valid, installation: true, installDate: future })
    expect(tooFar.success).toBe(false)
  })
  it("rejects a non-boolean installation flag", () => {
    expect(checkoutSchema.safeParse({ ...valid, installation: "yes" }).success).toBe(false)
  })
  it("ignores a fee or total sent by the browser", () => {
    const parsed = checkoutSchema.parse({ ...valid, installationFee: 0, total: 1 })
    expect(parsed).not.toHaveProperty("installationFee")
    expect(parsed).not.toHaveProperty("total")
  })
})
