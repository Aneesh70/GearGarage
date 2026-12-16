import { NextResponse } from "next/server"

import { ApiError, handle } from "@/lib/api/errors"
import { assertSameOrigin } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { rateLimit, WISHLIST_LIMIT } from "@/lib/rate-limit"
import { positiveIdSchema } from "@/lib/validation/garage"
import { addToWishlist, removeFromWishlist } from "@/lib/wishlist"

async function productId(context: RouteContext<"/api/wishlist/[productId]">): Promise<number> {
  const id = positiveIdSchema.safeParse((await context.params).productId)
  if (!id.success) throw new ApiError("VALIDATION", "Choose a product")
  return id.data
}

// Saves a product to the user's own wishlist. Writes: wishlist_items.
export const POST = handle(async (request: Request, context: RouteContext<"/api/wishlist/[productId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  rateLimit(request, "wishlist", WISHLIST_LIMIT)
  const { created } = await addToWishlist(user.id, await productId(context))
  return NextResponse.json({ saved: true }, { status: created ? 201 : 200 })
})

// Removes it from the user's own wishlist. Writes: wishlist_items.
export const DELETE = handle(async (request: Request, context: RouteContext<"/api/wishlist/[productId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  rateLimit(request, "wishlist", WISHLIST_LIMIT)
  await removeFromWishlist(user.id, await productId(context))
  return NextResponse.json({ saved: false })
})
