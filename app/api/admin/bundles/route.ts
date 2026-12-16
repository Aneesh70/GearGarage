import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { listAdminBundles, saveBundle } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { bundleSchema } from "@/lib/validation/bundles"

// All bundles, hidden ones included, with item total and saving. Reads: bundles, bundle_items, products.
export const GET = handle(async () => {
  await requireAdminApi()
  return NextResponse.json({ bundles: await listAdminBundles() })
})

// Creates a bundle; the price must be below the item total (422 otherwise). Writes: bundles, bundle_items.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const parsed = bundleSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  return NextResponse.json({ id: await saveBundle(null, parsed.data) }, { status: 201 })
})
