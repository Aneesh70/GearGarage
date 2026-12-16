import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db", () => ({ db: {} }))

import { checkCoupon } from "@/lib/coupons"
import { couponDiscount } from "@/lib/pricing"
import { couponSchema } from "@/lib/validation/coupons"

const coupon = { id: 1, code: "WELCOME10", percentOff: 10, amountOff: null, minOrder: 999, expiresAt: new Date("2027-01-01"), oneUsePerUser: true }
const client = { coupon: { findUnique: vi.fn() }, order: { count: vi.fn() } }
const check = (input: Partial<Parameters<typeof checkCoupon>[1]> = {}) =>
  checkCoupon(client as never, { userId: 1, code: " welcome10 ", subtotal: 1699, bundleSaving: 0, now: new Date("2026-12-16"), ...input })

describe("checkCoupon", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    client.coupon.findUnique.mockResolvedValue(coupon)
    client.order.count.mockResolvedValue(0)
  })
  it("accepts any spelling of the code and rounds a percentage down", async () => {
    await expect(check()).resolves.toEqual({ id: 1, code: "WELCOME10", discount: 169 })
    expect(client.coupon.findUnique).toHaveBeenCalledWith({ where: { code: "WELCOME10" } })
  })
  it("refuses an unknown code", async () => {
    client.coupon.findUnique.mockResolvedValue(null)
    await expect(check()).rejects.toThrow("does not exist")
  })
  it("refuses an expired code", async () => {
    await expect(check({ now: new Date("2027-01-02") })).rejects.toThrow("expired")
  })
  it("refuses below the minimum order and says how much is missing", async () => {
    await expect(check({ subtotal: 700 })).rejects.toThrow("Add Rs 299 more")
    await expect(check({ subtotal: 999 })).resolves.toMatchObject({ discount: 99 })
  })
  it("refuses a second use by the same user, only when the coupon says one use", async () => {
    client.order.count.mockResolvedValue(1)
    await expect(check()).rejects.toThrow("already used")
    expect(client.order.count).toHaveBeenCalledWith({ where: { userId: 1, couponId: 1 } })
    client.coupon.findUnique.mockResolvedValue({ ...coupon, oneUsePerUser: false })
    await expect(check()).resolves.toMatchObject({ discount: 169 })
  })
})

describe("couponDiscount", () => {
  it("never takes off more than is left after the bundle saving", () => {
    expect(couponDiscount({ percentOff: null, amountOff: 200 }, 1500, 0)).toBe(200)
    expect(couponDiscount({ percentOff: null, amountOff: 200 }, 150)).toBe(150)
    expect(couponDiscount({ percentOff: 100, amountOff: null }, 1000, 300)).toBe(700)
  })
})

describe("couponSchema", () => {
  const form = { code: " save5 ", type: "percent", value: 5, minOrder: 0, expiresOn: "2027-03-01", oneUsePerUser: true }
  it("stores the code in capitals", () => {
    expect(couponSchema.parse(form).code).toBe("SAVE5")
  })
  it("rejects more than 100 percent, a bad code and an impossible date", () => {
    expect(couponSchema.safeParse({ ...form, value: 101 }).success).toBe(false)
    expect(couponSchema.safeParse({ ...form, type: "amount", value: 101 }).success).toBe(true)
    expect(couponSchema.safeParse({ ...form, code: "A B" }).success).toBe(false)
    expect(couponSchema.safeParse({ ...form, expiresOn: "2027-02-30" }).success).toBe(false)
  })
})
