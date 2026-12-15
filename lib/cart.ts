import "server-only"

import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"
import { fitState, getFitSet, type FitState } from "@/lib/fit"
import { cartSubtotal } from "@/lib/pricing"

export type CartLine = {
  productId: number
  name: string
  category: "covers" | "lights" | "mats" | "phone_mounts"
  price: number
  stock: number
  imageUrl: string
  quantity: number
  // false when the product was hidden or sold out after it was added.
  available: boolean
  fit: FitState
}

export type Cart = {
  lines: CartLine[]
  itemCount: number
  subtotal: number
}

export async function getCart(userId: number, vehicleId: number | null): Promise<Cart> {
  const rows = await db.cartItem.findMany({
    where: { userId },
    orderBy: { id: "asc" },
    select: {
      quantity: true,
      product: {
        select: { id: true, name: true, category: true, price: true, stock: true, imageUrl: true, isActive: true },
      },
    },
  })

  const fitSet = await getFitSet(vehicleId, rows.map((row) => row.product.id))
  const lines: CartLine[] = rows.map(({ quantity, product }) => ({
    productId: product.id,
    name: product.name,
    category: product.category,
    price: product.price,
    stock: product.stock,
    imageUrl: product.imageUrl,
    quantity,
    available: product.isActive && product.stock > 0,
    fit: fitState(product.id, fitSet, vehicleId),
  }))

  // Only lines that can be bought count, and never more than the stock.
  const subtotal = cartSubtotal(
    lines.filter((line) => line.available).map((line) => ({ price: line.price, quantity: Math.min(line.quantity, line.stock) })),
  )
  return { lines, itemCount: lines.reduce((sum, line) => sum + line.quantity, 0), subtotal }
}

export async function getCartCount(userId: number): Promise<number> {
  const result = await db.cartItem.aggregate({ where: { userId }, _sum: { quantity: true } })
  return result._sum.quantity ?? 0
}

export type CartChange = { quantity: number; capped: boolean }

// Adds to the user's line (or creates it); the line never goes above the stock.
export async function addToCart(userId: number, productId: number, quantity: number): Promise<CartChange> {
  return db.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: productId, isActive: true },
      select: { stock: true },
    })
    if (!product) throw new ApiError("NOT_FOUND", "Product not found")
    if (product.stock <= 0) throw new ApiError("CONFLICT", "This product is out of stock")

    const existing = await tx.cartItem.findUnique({ where: { userId_productId: { userId, productId } } })
    const wanted = (existing?.quantity ?? 0) + quantity
    const next = Math.min(wanted, product.stock)

    await tx.cartItem.upsert({
      where: { userId_productId: { userId, productId } },
      create: { userId, productId, quantity: next },
      update: { quantity: next },
    })
    return { quantity: next, capped: next < wanted }
  })
}

// Sets the quantity of a line the user already has; above the stock it is capped (T-6).
export async function setCartQuantity(userId: number, productId: number, quantity: number): Promise<CartChange> {
  return db.$transaction(async (tx) => {
    const line = await tx.cartItem.findUnique({
      where: { userId_productId: { userId, productId } },
      select: { product: { select: { stock: true, isActive: true } } },
    })
    if (!line) throw new ApiError("NOT_FOUND", "That product is not in your cart")
    if (!line.product.isActive || line.product.stock <= 0) {
      throw new ApiError("CONFLICT", "This product is no longer available. Remove it from your cart.")
    }

    const next = Math.min(quantity, line.product.stock)
    await tx.cartItem.update({ where: { userId_productId: { userId, productId } }, data: { quantity: next } })
    return { quantity: next, capped: next < quantity }
  })
}

export async function removeFromCart(userId: number, productId: number): Promise<void> {
  const result = await db.cartItem.deleteMany({ where: { userId, productId } })
  if (result.count === 0) throw new ApiError("NOT_FOUND", "That product is not in your cart")
}
