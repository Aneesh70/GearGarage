import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireAdminApi } from "@/lib/auth/guards"
import { saveCoupon } from "@/lib/coupons"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { couponSchema } from "@/lib/validation/coupons"
import { positiveIdSchema } from "@/lib/validation/garage"

// Replaces one coupon. There is no delete: set a past expiry date to end it. Writes: coupons.
export const PATCH = handle(async (request: Request, context: RouteContext<"/api/admin/coupons/[id]">) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Coupon not found")
  const parsed = couponSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  return NextResponse.json(await saveCoupon(id.data, parsed.data))
})
