import { NextResponse } from "next/server"

import { ApiError, handle } from "@/lib/api/errors"
import { requireUserApi } from "@/lib/auth/guards"
import { formatOrderNumber, getOrderDetail } from "@/lib/orders"
import { positiveIdSchema } from "@/lib/validation/garage"

// One order of the logged-in user. Someone else's order, a missing one and a bad id all answer
// 404 in the same way (T-8). Reads: orders, order_items, products.
export const GET = handle(async (_request: Request, context: RouteContext<"/api/orders/[id]">) => {
  const user = await requireUserApi()

  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Order not found")

  const order = await getOrderDetail(user.id, id.data)
  if (!order) throw new ApiError("NOT_FOUND", "Order not found")

  return NextResponse.json({ order: { ...order, orderNumber: formatOrderNumber(order.id) } })
})
