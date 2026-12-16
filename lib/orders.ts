import "server-only"

import { randomBytes } from "node:crypto"

import { ApiError } from "@/lib/api/errors"
import { loadPricedBundles } from "@/lib/bundles"
import { checkCoupon } from "@/lib/coupons"
import { db } from "@/lib/db"
import { bundleSaving, cartSubtotal, INSTALLATION_FEE, orderTotal } from "@/lib/pricing"
import type { CheckoutInput } from "@/lib/validation/checkout"

// Display order number: GG- + (1000 + id), as in docs/design/05, section 6.
const ORDER_NUMBER_BASE = 1000
export function formatOrderNumber(orderId: number): string {
  return `GG-${ORDER_NUMBER_BASE + orderId}`
}

export type StockShortage = { productId: number; name: string; requested: number; available: number }

// The checkout transaction (docs/design/05, section 6). Nothing from the browser except the
// address, the payment method, the installation choice and a coupon code is used: prices, stock and items come from the database, and
// the user id comes from the session. If anything fails, everything rolls back: stock, order and cart.
export async function placeOrder(userId: number, input: CheckoutInput): Promise<{ orderId: number }> {
  return db.$transaction(async (tx) => {
    // A no-op update locks this user's row until the order is saved, so two checkouts at the same
    // moment cannot both pass the one-use-per-user coupon check.
    if (input.couponCode) await tx.user.updateMany({ where: { id: userId }, data: { id: userId } })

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
    // The fee and the date come from the server's rules, never from the browser: the fee is fixed,
    // and the date is only kept when installation was chosen (it is a calendar date, no time).
    const installationFee = input.installation ? INSTALLATION_FEE : 0
    const installDate = input.installation && input.installDate ? new Date(`${input.installDate}T00:00:00Z`) : null
    // Bundle saving (S-5): re-checked now against the lines being bought, so an item removed from the
    // cart after adding the bundle gives no saving. It is stored as the order's discount.
    const bought = new Map(lines.map(({ product, quantity }) => [product.id, quantity]))
    const saving = bundleSaving(await loadPricedBundles(tx, userId), bought).total
    // A coupon that no longer applies refuses the whole order: it is never silently dropped.
    const coupon = input.couponCode
      ? await checkCoupon(tx, { userId, code: input.couponCode, subtotal, bundleSaving: saving })
      : null
    const discount = saving + (coupon?.discount ?? 0)
    const total = orderTotal({ subtotal, discount, installationFee })

    const order = await tx.order.create({
      data: {
        userId,
        subtotal,
        installationFee,
        installDate,
        discount,
        couponId: coupon?.id ?? null,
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
    select: { id: true, total: true, status: true, installationFee: true, installDate: true, createdAt: true },
  })
}

// Show the latest orders only; a demo shopper has a handful.
export const ORDERS_LIST_LIMIT = 50

export type OrderListItem = {
  id: number
  createdAt: Date
  total: number
  status: "placed" | "shipped" | "delivered"
  itemCount: number
}

// Every order query is limited to the logged-in user (docs/design/05, section 4).
export async function listOrders(userId: number): Promise<OrderListItem[]> {
  const rows = await db.order.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: ORDERS_LIST_LIMIT,
    select: {
      id: true,
      createdAt: true,
      total: true,
      status: true,
      items: { select: { quantity: true } },
    },
  })
  return rows.map(({ items, ...order }) => ({
    ...order,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
  }))
}

// One order with its items. Another user's order and a missing order both return null, so the
// page and the API answer them identically (T-8). Prices are the ones paid, never today's prices.
export const ORDER_DETAIL_SELECT = {
  id: true,
  createdAt: true,
  status: true,
  subtotal: true,
  installationFee: true,
  installDate: true,
  discount: true,
  total: true,
  name: true,
  phone: true,
  address: true,
  city: true,
  pincode: true,
  paymentRef: true,
  items: {
    orderBy: { id: "asc" },
    select: {
      quantity: true,
      priceAtPurchase: true,
      product: { select: { id: true, name: true, imageUrl: true, isActive: true } },
    },
  },
} as const

export async function getOrderDetail(userId: number, orderId: number) {
  return db.order.findFirst({ where: { id: orderId, userId }, select: ORDER_DETAIL_SELECT })
}

export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getOrderDetail>>>
