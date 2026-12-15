import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { advanceOrderStatus } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { statusBodySchema } from "@/lib/validation/admin"
import { positiveIdSchema } from "@/lib/validation/garage"

// Moves an order forward one step (placed, shipped, delivered). Anything else is a 422. Writes: orders.
export const PATCH = handle(async (request: Request, context: RouteContext<"/api/admin/orders/[id]/status">) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Order not found")
  const parsed = statusBodySchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  return NextResponse.json({ id: id.data, status: await advanceOrderStatus(id.data, parsed.data.status) })
})
