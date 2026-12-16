import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireAdminApi } from "@/lib/auth/guards"
import { listCoupons, saveCoupon } from "@/lib/coupons"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { couponSchema } from "@/lib/validation/coupons"

// Every coupon with how often it was used. Reads: coupons, orders.
export const GET = handle(async () => {
  await requireAdminApi()
  return NextResponse.json({ coupons: await listCoupons() })
})

// Adds a coupon; a code that exists is a 409. Writes: coupons.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const parsed = couponSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  return NextResponse.json(await saveCoupon(null, parsed.data), { status: 201 })
})
