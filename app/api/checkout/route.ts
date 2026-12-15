import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { formatOrderNumber, placeOrder } from "@/lib/orders"
import { CHECKOUT_LIMIT, rateLimit } from "@/lib/rate-limit"
import { checkoutSchema } from "@/lib/validation/checkout"

// Places the order from the logged-in user's cart in one transaction (docs/design/05, section 6).
// Input is only the address and the payment method. Writes: orders, order_items, products (stock),
// cart_items, cart_bundles.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  rateLimit(request, "checkout", CHECKOUT_LIMIT)

  const parsed = checkoutSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  const { orderId } = await placeOrder(user.id, parsed.data)
  return NextResponse.json({ orderId, orderNumber: formatOrderNumber(orderId) }, { status: 201 })
})
