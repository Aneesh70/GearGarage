import { NextResponse } from "next/server"

import { ApiError, handle } from "@/lib/api/errors"
import { getAdminOrder } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { formatOrderNumber } from "@/lib/orders"
import { positiveIdSchema } from "@/lib/validation/garage"

// One order of any user. Reads: orders, order_items, products.
export const GET = handle(async (_request: Request, context: RouteContext<"/api/admin/orders/[id]">) => {
  await requireAdminApi()
  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Order not found")
  const order = await getAdminOrder(id.data)
  if (!order) throw new ApiError("NOT_FOUND", "Order not found")
  return NextResponse.json({ order: { ...order, orderNumber: formatOrderNumber(order.id) } })
})
