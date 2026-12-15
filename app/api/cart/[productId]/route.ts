import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { removeFromCart, setCartQuantity } from "@/lib/cart"
import { setQuantitySchema } from "@/lib/validation/cart"
import { positiveIdSchema } from "@/lib/validation/garage"

async function readProductId(context: RouteContext<"/api/cart/[productId]">): Promise<number> {
  const id = positiveIdSchema.safeParse((await context.params).productId)
  if (!id.success) throw new ApiError("NOT_FOUND", "That product is not in your cart")
  return id.data
}

// Sets a line's quantity (1 up to the stock; above it is capped). Writes: cart_items.
export const PATCH = handle(async (request: Request, context: RouteContext<"/api/cart/[productId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  const productId = await readProductId(context)

  const parsed = setQuantitySchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  return NextResponse.json(await setCartQuantity(user.id, productId, parsed.data.quantity))
})

// Removes a line. Writes: cart_items.
export const DELETE = handle(async (request: Request, context: RouteContext<"/api/cart/[productId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  const productId = await readProductId(context)

  await removeFromCart(user.id, productId)
  return NextResponse.json({ ok: true })
})
