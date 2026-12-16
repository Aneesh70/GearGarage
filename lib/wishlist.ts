import "server-only"

import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"
import { fitState, getFitSet } from "@/lib/fit"
import type { ProductCardData } from "@/lib/products"

// The wishlist (O-7). Every query is limited to the logged-in user's id.

export async function isWishlisted(userId: number, productId: number): Promise<boolean> {
  const row = await db.wishlistItem.findUnique({ where: { userId_productId: { userId, productId } }, select: { userId: true } })
  return row !== null
}

export async function addToWishlist(userId: number, productId: number): Promise<{ created: boolean }> {
  const product = await db.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true } })
  if (!product) throw new ApiError("NOT_FOUND", "That product does not exist")
  const result = await db.wishlistItem.createMany({ data: [{ userId, productId }], skipDuplicates: true })
  return { created: result.count > 0 }
}

// Removing something that is not there is not an error.
export async function removeFromWishlist(userId: number, productId: number): Promise<void> {
  await db.wishlistItem.deleteMany({ where: { userId, productId } })
}

export type WishlistEntry = ProductCardData & { isActive: boolean }

export async function listWishlist(userId: number, vehicleId: number | null): Promise<WishlistEntry[]> {
  const rows = await db.wishlistItem.findMany({
    where: { userId },
    orderBy: { productId: "asc" },
    select: { product: { select: { id: true, name: true, category: true, price: true, stock: true, imageUrl: true, isActive: true } } },
  })
  const fitSet = await getFitSet(vehicleId, rows.map((row) => row.product.id))
  return rows.map(({ product }) => ({ ...product, fit: fitState(product.id, fitSet, vehicleId) }))
}
