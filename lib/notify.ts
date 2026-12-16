import "server-only"

import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"

// "Notify me" (O-4): remembers that a shopper wants a sold-out part. No email is sent (email is out
// of scope); the request is only stored in notify_requests, one row per shopper and product.

export async function hasRequestedNotify(userId: number, productId: number): Promise<boolean> {
  const row = await db.notifyRequest.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { userId: true },
  })
  return row !== null
}

// Returns whether a new request was saved; asking again is not an error.
export async function requestNotify(userId: number, productId: number): Promise<{ created: boolean }> {
  const product = await db.product.findFirst({ where: { id: productId, isActive: true }, select: { stock: true } })
  if (!product) throw new ApiError("NOT_FOUND", "That product does not exist")
  if (product.stock > 0) throw new ApiError("CONFLICT", "This product is in stock. You can add it to your cart.")

  if (await hasRequestedNotify(userId, productId)) return { created: false }
  try {
    await db.notifyRequest.create({ data: { userId, productId } })
  } catch (error) {
    // Two clicks at once: the other request saved the row first.
    if ((error as { code?: string }).code !== "P2002") throw error
    return { created: false }
  }
  return { created: true }
}
