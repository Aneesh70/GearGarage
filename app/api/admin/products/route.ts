import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { listAdminProducts, saveProduct } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { adminProductsQuerySchema, productSchema } from "@/lib/validation/admin"

// All products, hidden ones included. Reads: products.
export const GET = handle(async (request: Request) => {
  await requireAdminApi()
  const query = adminProductsQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
  if (!query.success) throw validationError(query.error)
  return NextResponse.json({ products: await listAdminProducts(query.data.q) })
})

// Adds a product with its fit rows (T-11: the server rejects a price of 0 or below and negative stock).
// Writes: products, product_fits.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const parsed = productSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  return NextResponse.json({ id: await saveProduct(null, parsed.data) }, { status: 201 })
})
