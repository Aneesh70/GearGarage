import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { addToCart, getCart } from "@/lib/cart"
import { getActiveVehicle } from "@/lib/vehicles"
import { addToCartSchema } from "@/lib/validation/cart"

// The logged-in user's cart with fit flags and the subtotal. Reads: cart_items, products.
export const GET = handle(async () => {
  const user = await requireUserApi()
  const vehicle = await getActiveVehicle()
  return NextResponse.json(await getCart(user.id, vehicle?.id ?? null))
})

// Adds a product (or raises its quantity), capped at stock. Writes: cart_items.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  const user = await requireUserApi()

  const parsed = addToCartSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  const change = await addToCart(user.id, parsed.data.productId, parsed.data.quantity)
  return NextResponse.json(change, { status: 201 })
})
