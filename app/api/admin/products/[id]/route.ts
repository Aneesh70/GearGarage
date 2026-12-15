import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { deleteProduct, getAdminProduct, saveProduct, setProductActive } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { activeSchema, productSchema } from "@/lib/validation/admin"
import { positiveIdSchema } from "@/lib/validation/garage"

async function productId(context: RouteContext<"/api/admin/products/[id]">): Promise<number> {
  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Product not found")
  return id.data
}

// One product with its fitting vehicle ids. Reads: products, product_fits.
export const GET = handle(async (_request: Request, context: RouteContext<"/api/admin/products/[id]">) => {
  await requireAdminApi()
  const product = await getAdminProduct(await productId(context))
  if (!product) throw new ApiError("NOT_FOUND", "Product not found")
  return NextResponse.json({ product })
})

// Either the Hide / Show toggle ({ isActive }) or a full edit; a full edit replaces the fit rows.
// Writes: products, product_fits.
export const PATCH = handle(async (request: Request, context: RouteContext<"/api/admin/products/[id]">) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const id = await productId(context)
  const body = await readJson(request)

  const toggle = activeSchema.safeParse(body)
  if (toggle.success) {
    await setProductActive(id, toggle.data.isActive)
    return NextResponse.json({ id, isActive: toggle.data.isActive })
  }
  const parsed = productSchema.safeParse(body)
  if (!parsed.success) throw validationError(parsed.error)
  await saveProduct(id, parsed.data)
  return NextResponse.json({ id })
})

// Hides a product that has orders; deletes one that never sold. Writes: products (and fit rows by cascade).
export const DELETE = handle(async (request: Request, context: RouteContext<"/api/admin/products/[id]">) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  return NextResponse.json(await deleteProduct(await productId(context)))
})
