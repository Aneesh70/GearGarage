import "server-only"

import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"
import { bundleFitState, getFitSet, type FitState } from "@/lib/fit"
import { setSaving, type PricedBundle } from "@/lib/pricing"
import { BUNDLE_CART_MAX } from "@/lib/validation/bundles"

// Bundles for shoppers (S-5, docs/design/04 section 8: the cart keeps normal item rows and
// cart_bundles remembers which bundles were added, so the saving can be re-checked at checkout).

export type BundleItemView = {
  productId: number
  name: string
  category: "covers" | "lights" | "mats" | "phone_mounts"
  imageUrl: string
  price: number
  quantity: number
  stock: number
  isActive: boolean
}

export type BundleView = {
  id: number
  name: string
  price: number
  // What the items cost when bought one by one.
  itemTotal: number
  saving: number
  items: BundleItemView[]
  // "fits" only if every item fits; price and stock play no part (lib/fit.ts).
  fit: FitState
  // False when an item is hidden or sold out, so the whole bundle cannot be bought now.
  available: boolean
}

const ITEM_SELECT = {
  quantity: true,
  product: { select: { id: true, name: true, category: true, imageUrl: true, price: true, stock: true, isActive: true } },
} as const

type BundleRow = {
  id: number
  name: string
  bundlePrice: number
  items: { quantity: number; product: { id: number; name: string; category: BundleItemView["category"]; imageUrl: string; price: number; stock: number; isActive: boolean } }[]
}

function toView(row: BundleRow, fit: FitState): BundleView {
  const items: BundleItemView[] = row.items
    .map(({ quantity, product }) => ({
      productId: product.id,
      name: product.name,
      category: product.category,
      imageUrl: product.imageUrl,
      price: product.price,
      quantity,
      stock: product.stock,
      isActive: product.isActive,
    }))
    .sort((a, b) => a.productId - b.productId)
  const itemTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return {
    id: row.id,
    name: row.name,
    price: row.bundlePrice,
    itemTotal,
    saving: setSaving({ price: row.bundlePrice, items }),
    items,
    fit,
    available: items.every((item) => item.isActive && item.stock >= item.quantity),
  }
}

// Active bundles with the fit tag for the shopper's active vehicle. Reads: bundles, bundle_items,
// products, product_fits.
export async function listBundles(vehicleId: number | null): Promise<BundleView[]> {
  const rows = await db.bundle.findMany({
    where: { isActive: true },
    orderBy: { id: "asc" },
    select: { id: true, name: true, bundlePrice: true, items: { select: ITEM_SELECT } },
  })
  const fitSet = await getFitSet(vehicleId, [...new Set(rows.flatMap((row) => row.items.map((item) => item.product.id)))])
  return rows.map((row) => toView(row, bundleFitState(row.items.map((item) => item.product.id), fitSet, vehicleId)))
}

// The bundles in a user's cart, priced with today's product prices. Hidden bundles are left out
// (they give no saving). `client` is the database or a transaction.
export async function loadPricedBundles(
  client: Pick<typeof db, "cartBundle">,
  userId: number,
): Promise<(PricedBundle & { name: string })[]> {
  const rows = await client.cartBundle.findMany({
    where: { userId, bundle: { isActive: true } },
    orderBy: { bundleId: "asc" },
    select: {
      quantity: true,
      bundle: { select: { id: true, name: true, bundlePrice: true, items: { select: { quantity: true, product: { select: { id: true, price: true } } } } } },
    },
  })
  return rows.map(({ quantity, bundle }) => ({
    id: bundle.id,
    name: bundle.name,
    price: bundle.bundlePrice,
    quantity,
    items: bundle.items.map((item) => ({ productId: item.product.id, price: item.product.price, quantity: item.quantity })),
  }))
}

export type AddBundleResult = { bundleQuantity: number; capped: boolean }

// Adds one set of a bundle: every item goes into the cart (capped at its stock) and the bundle is
// remembered. A hidden item or one with no stock blocks the whole bundle (409, item named).
// Writes: cart_items, cart_bundles.
export async function addBundleToCart(userId: number, bundleId: number): Promise<AddBundleResult> {
  return db.$transaction(async (tx) => {
    const bundle = await tx.bundle.findFirst({ where: { id: bundleId, isActive: true }, select: { id: true, items: { select: ITEM_SELECT } } })
    if (!bundle) throw new ApiError("NOT_FOUND", "Bundle not found")
    const blocked = bundle.items.find(({ product }) => !product.isActive || product.stock <= 0)
    if (blocked) throw new ApiError("CONFLICT", `Sorry, ${blocked.product.name} is not available right now, so this bundle cannot be added.`)

    let capped = false
    for (const { quantity, product } of bundle.items) {
      const existing = await tx.cartItem.findUnique({ where: { userId_productId: { userId, productId: product.id } } })
      const wanted = (existing?.quantity ?? 0) + quantity
      const next = Math.min(wanted, product.stock)
      if (next < wanted) capped = true
      await tx.cartItem.upsert({
        where: { userId_productId: { userId, productId: product.id } },
        create: { userId, productId: product.id, quantity: next },
        update: { quantity: next },
      })
    }

    const current = await tx.cartBundle.findUnique({ where: { userId_bundleId: { userId, bundleId } } })
    const bundleQuantity = Math.min((current?.quantity ?? 0) + 1, BUNDLE_CART_MAX)
    await tx.cartBundle.upsert({
      where: { userId_bundleId: { userId, bundleId } },
      create: { userId, bundleId, quantity: bundleQuantity },
      update: { quantity: bundleQuantity },
    })
    return { bundleQuantity, capped }
  })
}

// Removes the bundle and takes its quantities out of the cart lines (a line that reaches 0 is
// deleted). Works for a hidden bundle too, so a shopper is never stuck with it.
// Writes: cart_items, cart_bundles.
export async function removeBundleFromCart(userId: number, bundleId: number): Promise<void> {
  await db.$transaction(async (tx) => {
    const entry = await tx.cartBundle.findUnique({
      where: { userId_bundleId: { userId, bundleId } },
      select: { quantity: true, bundle: { select: { items: { select: { productId: true, quantity: true } } } } },
    })
    if (!entry) throw new ApiError("NOT_FOUND", "That bundle is not in your cart")

    for (const item of entry.bundle.items) {
      const line = await tx.cartItem.findUnique({ where: { userId_productId: { userId, productId: item.productId } } })
      if (!line) continue
      const left = line.quantity - item.quantity * entry.quantity
      if (left > 0) await tx.cartItem.update({ where: { userId_productId: { userId, productId: item.productId } }, data: { quantity: left } })
      else await tx.cartItem.delete({ where: { userId_productId: { userId, productId: item.productId } } })
    }
    await tx.cartBundle.delete({ where: { userId_bundleId: { userId, bundleId } } })
  })
}
