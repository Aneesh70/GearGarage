import "server-only"

import type { Prisma } from "@/generated/prisma/client"
import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"
import { formatRupees, todayInKolkata } from "@/lib/format"
import { couponDiscount } from "@/lib/pricing"
import { normaliseCode, type CouponInput } from "@/lib/validation/coupons"

export type AppliedCoupon = { id: number; code: string; discount: number }

// The one place a coupon is judged (O-7), used by the preview and again inside the checkout
// transaction. `subtotal` and `bundleSaving` always come from the server's own cart.
export async function checkCoupon(
  client: Pick<Prisma.TransactionClient, "coupon" | "order">,
  input: { userId: number; code: string; subtotal: number; bundleSaving: number; now?: Date },
): Promise<AppliedCoupon> {
  const reject = (message: string) => new ApiError("CONFLICT", message, { details: { coupon: true } })

  const coupon = await client.coupon.findUnique({ where: { code: normaliseCode(input.code) } })
  if (!coupon) throw reject("That coupon code does not exist.")
  if (coupon.expiresAt <= (input.now ?? new Date())) throw reject(`${coupon.code} has expired.`)
  if (input.subtotal < coupon.minOrder) {
    throw reject(`${coupon.code} needs a subtotal of ${formatRupees(coupon.minOrder)}. Add ${formatRupees(coupon.minOrder - input.subtotal)} more.`)
  }
  if (coupon.oneUsePerUser && (await client.order.count({ where: { userId: input.userId, couponId: coupon.id } })) > 0) {
    throw reject(`You have already used ${coupon.code}.`)
  }

  const discount = couponDiscount(coupon, input.subtotal, input.bundleSaving)
  if (discount <= 0) throw reject(`${coupon.code} gives no saving on this cart.`)
  return { id: coupon.id, code: coupon.code, discount }
}

// --- Admin ---

// A coupon is valid until the end of its expiry day in India.
const endOfDay = (day: string) => new Date(`${day}T23:59:59+05:30`)

const toRow = (input: CouponInput) => ({
  code: input.code,
  percentOff: input.type === "percent" ? input.value : null,
  amountOff: input.type === "amount" ? input.value : null,
  minOrder: input.minOrder,
  expiresAt: endOfDay(input.expiresOn),
  oneUsePerUser: input.oneUsePerUser,
})

export async function listCoupons(now: Date = new Date()) {
  const rows = await db.coupon.findMany({ orderBy: { id: "desc" }, include: { _count: { select: { orders: true } } } })
  return rows.map(({ _count, ...coupon }) => ({ ...coupon, used: _count.orders, expired: coupon.expiresAt <= now }))
}

export async function getCouponForm(id: number): Promise<CouponInput | null> {
  const coupon = await db.coupon.findUnique({ where: { id } })
  if (!coupon) return null
  return {
    code: coupon.code,
    type: coupon.percentOff !== null ? "percent" : "amount",
    value: coupon.percentOff ?? coupon.amountOff ?? 0,
    minOrder: coupon.minOrder,
    expiresOn: todayInKolkata(coupon.expiresAt),
    oneUsePerUser: coupon.oneUsePerUser,
  }
}

// Creates (no id) or replaces a coupon. Past orders keep the discount they were given.
export async function saveCoupon(id: number | null, input: CouponInput): Promise<{ id: number }> {
  try {
    if (id === null) return await db.coupon.create({ data: toRow(input), select: { id: true } })
    return await db.coupon.update({ where: { id }, data: toRow(input), select: { id: true } })
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === "P2002") throw new ApiError("CONFLICT", "That code already exists", { fields: { code: "That code already exists" } })
    if (code === "P2025") throw new ApiError("NOT_FOUND", "Coupon not found")
    throw error
  }
}
