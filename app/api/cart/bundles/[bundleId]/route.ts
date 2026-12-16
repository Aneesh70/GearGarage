import { NextResponse } from "next/server"

import { ApiError, handle } from "@/lib/api/errors"
import { assertSameOrigin } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { removeBundleFromCart } from "@/lib/bundles"
import { positiveIdSchema } from "@/lib/validation/garage"

// Removes the bundle and its quantities from the user's cart. Writes: cart_items, cart_bundles
// (always for the session user).
export const DELETE = handle(async (request: Request, context: RouteContext<"/api/cart/bundles/[bundleId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()

  const id = positiveIdSchema.safeParse((await context.params).bundleId)
  if (!id.success) throw new ApiError("NOT_FOUND", "That bundle is not in your cart")

  await removeBundleFromCart(user.id, id.data)
  return NextResponse.json({ removed: true })
})
