import * as z from "zod"

export const COUPON_CODE_MIN = 3
export const COUPON_CODE_MAX = 20

// Codes are stored in capitals, so typing "welcome10 " works too.
export const normaliseCode = (value: string) => value.trim().toUpperCase()

// Body of POST /api/coupons/validate: only the code. The server reads the cart itself.
export const couponCodeSchema = z.object({
  code: z.string({ error: "Enter a coupon code" }).trim().min(1, "Enter a coupon code").max(40, "That code is too long"),
})

function isRealDay(value: string): boolean {
  const ms = Date.parse(`${value}T00:00:00Z`)
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value
}

// The admin's coupon form. A past expiry date is allowed: that is how a coupon is ended.
export const couponSchema = z
  .object({
    code: z
      .string({ error: "Enter a code" })
      .transform(normaliseCode)
      .pipe(z.string().regex(new RegExp(`^[A-Z0-9]{${COUPON_CODE_MIN},${COUPON_CODE_MAX}}$`), "Use 3 to 20 letters and numbers")),
    type: z.enum(["percent", "amount"], { error: "Choose percent or amount" }),
    value: z.number({ error: "Enter the discount" }).int("Use a whole number").positive("The discount must be above 0").max(10_000_000, "Too high"),
    minOrder: z.number({ error: "Enter the minimum order (0 for none)" }).int("Use a whole number").min(0, "Cannot be negative").max(10_000_000, "Too high"),
    expiresOn: z.string({ error: "Choose the expiry date" }).refine(isRealDay, "Choose the expiry date"),
    oneUsePerUser: z.boolean({ error: "Choose the use limit" }),
  })
  .superRefine((coupon, ctx) => {
    if (coupon.type === "percent" && coupon.value > 100) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "A percentage cannot be above 100" })
    }
  })

export type CouponInput = z.infer<typeof couponSchema>
