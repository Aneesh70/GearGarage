import { NextResponse } from "next/server"

import { ApiError, handle } from "@/lib/api/errors"
import { assertSameOrigin } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { requestNotify } from "@/lib/notify"
import { NOTIFY_LIMIT, rateLimit } from "@/lib/rate-limit"
import { positiveIdSchema } from "@/lib/validation/garage"

// "Notify me" for a sold-out part. Logged-in users only. Writes: notify_requests.
export const POST = handle(async (request: Request, context: RouteContext<"/api/notify/[productId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  rateLimit(request, "notify", NOTIFY_LIMIT)

  const productId = positiveIdSchema.safeParse((await context.params).productId)
  if (!productId.success) throw new ApiError("VALIDATION", "Choose a product")

  const { created } = await requestNotify(user.id, productId.data)
  return NextResponse.json({ ok: true }, { status: created ? 201 : 200 })
})
