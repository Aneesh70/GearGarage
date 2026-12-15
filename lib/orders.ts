import "server-only"

import { randomBytes } from "node:crypto"

import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"
import { cartSubtotal, orderTotal } from "@/lib/pricing"
import type { CheckoutInput } from "@/lib/validation/checkout"

// Display order number: GG- + (1000 + id), as in docs/design/05, section 6.
const ORDER_NUMBER_BASE = 1000
export function formatOrderNumber(orderId: number): string {
  return `GG-${ORDER_NUMBER_BASE + orderId}`
}

export type StockShortage = { productId: number; name: string; requested: number; available: number }

// The checkout transaction (docs/design/05, section 6). Nothing from the browser except the
// address and the payment method is used: prices, stock and items come from the database, and
// the user id comes from the session. If anything fails, everything rolls back: stock, order and cart.
export async function placeOrder(userId: number, input: CheckoutInput): Promise<{ orderId: number }> {
  return db.$transaction(async (tx) => {
    // Sorted by product id so every buyer locks rows in the same order.
    const lines = await tx.cartItem.findMany({
      where: { userId },
      orderBy: { productId: "asc" },
      select: {
        quantity: true,
        product: { select: { id: true, name: true, price: true, stock: true, isActive: true } },
      },
    })
    if (lines.length === 0) throw new ApiError("CONFLICT", "Your cart is empty")

    const shortages: StockShortage[] = lines
      .filter(({ product, quantity }) => !product.isActive || product.stock < quantity)
      .map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        requested: quantity,
        available: product.isActive ? product.stock : 0,
      }))
    if (shortages.length > 0) throw stockError(shortages)

    const subtotal = cartSubtotal(lines.map(({ product, quantity }) => ({ price: product.price, quantity })))
    const total = orderTotal({ subtotal })

    const order = await tx.order.create({
      data: {
        userId,
        subtotal,
        installationFee: 0,
        discount: 0,
        total,
        status: "placed",
        name: input.name,
        phone: input.phone,
        address: input.address,
        city: input.city,
        pincode: input.pincode,
        paymentRef: `DEMO-${input.paymentMethod.toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`,
        items: {
          create: lines.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
            priceAtPurchase: product.price,
          })),
        },
      },
      select: { id: true },
    })

    // Guarded update: only succeeds while enough stock is left, so two buyers cannot both take the last unit.
    for (const { product, quantity } of lines) {
      const updated = await tx.product.updateMany({
        where: { id: product.id, isActive: true, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      })
      if (updated.count === 0) {
        const current = await tx.product.findUnique({ where: { id: product.id }, select: { stock: true } })
        throw stockError([
          { productId: product.id, name: product.name, requested: quantity, available: current?.stock ?? 0 },
        ])
      }
    }

    await tx.cartItem.deleteMany({ where: { userId } })
    await tx.cartBundle.deleteMany({ where: { userId } })
    return { orderId: order.id }
  })
}

function stockError(shortages: StockShortage[]): ApiError {
  const first = shortages[0]
  const message =
    shortages.length === 1
      ? `Sorry, ${first.name} has only ${first.available} left. Nothing was charged.`
      : `Sorry, ${shortages.length} items do not have enough stock. Nothing was charged.`
  return new ApiError("CONFLICT", message, { details: { shortages } })
}

// For the confirmation page: only the owner's own order is ever returned.
export async function getOrderForUser(userId: number, orderId: number) {
  return db.order.findFirst({
    where: { id: orderId, userId },
    select: { id: true, total: true, status: true, installDate: true, createdAt: true },
  })
}
