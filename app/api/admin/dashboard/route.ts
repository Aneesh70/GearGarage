import { NextResponse } from "next/server"

import { handle } from "@/lib/api/errors"
import { requireAdminApi } from "@/lib/auth/guards"
import { getDashboard } from "@/lib/dashboard"

// The admin dashboard numbers. Reads: orders, order_items, products.
export const GET = handle(async () => {
  await requireAdminApi()
  return NextResponse.json(await getDashboard())
})
