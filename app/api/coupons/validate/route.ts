import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { getCart } from "@/lib/cart"
import { checkCoupon } from "@/lib/coupons"
import { db } from "@/lib/db"
import { COUPON_LIMIT, rateLimit } from "@/lib/rate-limit"
import { couponCodeSchema } from "@/lib/validation/coupons"

// Previews a coupon on the user's own cart; nothing is saved. Checkout checks it again.
// Reads: coupons, orders, cart_items.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  rateLimit(request, "coupon", COUPON_LIMIT)
  const parsed = couponCodeSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  const cart = await getCart(user.id, null)
  if (cart.lines.length === 0) throw new ApiError("CONFLICT", "Your cart is empty")
  const { code, discount } = await checkCoupon(db, {
    userId: user.id,
    code: parsed.data.code,
    subtotal: cart.subtotal,
    bundleSaving: cart.bundleSaving,
  })
  return NextResponse.json({ code, discount, subtotal: cart.subtotal })
})
