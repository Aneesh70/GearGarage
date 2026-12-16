import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { deleteBundle, getAdminBundle, saveBundle, setBundleActive } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { activeSchema } from "@/lib/validation/admin"
import { bundleSchema } from "@/lib/validation/bundles"
import { positiveIdSchema } from "@/lib/validation/garage"

async function bundleId(context: RouteContext<"/api/admin/bundles/[id]">): Promise<number> {
  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Bundle not found")
  return id.data
}

// One bundle with its items. Reads: bundles, bundle_items.
export const GET = handle(async (_request: Request, context: RouteContext<"/api/admin/bundles/[id]">) => {
  await requireAdminApi()
  const bundle = await getAdminBundle(await bundleId(context))
  if (!bundle) throw new ApiError("NOT_FOUND", "Bundle not found")
  return NextResponse.json({ bundle })
})

// Either the Hide / Show toggle ({ isActive }) or a full edit that replaces the items.
// Writes: bundles, bundle_items.
export const PATCH = handle(async (request: Request, context: RouteContext<"/api/admin/bundles/[id]">) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const id = await bundleId(context)
  const body = await readJson(request)

  const toggle = activeSchema.safeParse(body)
  if (toggle.success) {
    await setBundleActive(id, toggle.data.isActive)
    return NextResponse.json({ id, isActive: toggle.data.isActive })
  }
  const parsed = bundleSchema.safeParse(body)
  if (!parsed.success) throw validationError(parsed.error)
  await saveBundle(id, parsed.data)
  return NextResponse.json({ id })
})

// Deletes the bundle (orders keep only the saving they were charged). Writes: bundles, bundle_items, cart_bundles.
export const DELETE = handle(async (request: Request, context: RouteContext<"/api/admin/bundles/[id]">) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  await deleteBundle(await bundleId(context))
  return NextResponse.json({ deleted: true })
})
