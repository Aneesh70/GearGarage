import { NextResponse } from "next/server"

import { handle } from "@/lib/api/errors"
import { requireUserApi } from "@/lib/auth/guards"
import { listOrders } from "@/lib/orders"

// The logged-in user's orders, newest first. Reads: orders, order_items (always where user_id = me).
export const GET = handle(async () => {
  const user = await requireUserApi()
  return NextResponse.json({ orders: await listOrders(user.id) })
})
