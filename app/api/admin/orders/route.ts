import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { listAllOrders } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { adminOrdersQuerySchema } from "@/lib/validation/admin"

// All users' orders, newest first, optionally filtered by status. Reads: orders, users (name only).
export const GET = handle(async (request: Request) => {
  await requireAdminApi()
  const query = adminOrdersQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
  if (!query.success) throw validationError(query.error)
  return NextResponse.json({ orders: await listAllOrders(query.data.status) })
})
