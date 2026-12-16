import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { addBundleToCart } from "@/lib/bundles"
import { cartBundleSchema } from "@/lib/validation/bundles"

// Adds one set of a bundle: its items go into the cart (each capped at stock) and the bundle is
// remembered so checkout can apply the saving. Writes: cart_items, cart_bundles.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  const user = await requireUserApi()

  const parsed = cartBundleSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  return NextResponse.json(await addBundleToCart(user.id, parsed.data.bundleId), { status: 201 })
})
