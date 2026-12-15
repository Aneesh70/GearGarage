import "server-only"

import type { Prisma } from "@/generated/prisma/client"
import { db } from "@/lib/db"
import { fitState, fitsOnlyWhere, getFitSet, type FitState } from "@/lib/fit"
import type { CatalogueQuery } from "@/lib/validation/catalogue"

export const PAGE_SIZE = 12

export type ProductCardData = {
  id: number
  name: string
  category: "covers" | "lights" | "mats" | "phone_mounts"
  price: number
  stock: number
  imageUrl: string
  fit: FitState
}

export type ProductList = {
  items: ProductCardData[]
  total: number
  page: number
  pageCount: number
  // "Fits my vehicle only" was requested but there is no vehicle, so it was ignored.
  fitIgnored: boolean
}

const orderBy: Record<CatalogueQuery["sort"], Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  price_asc: [{ price: "asc" }, { id: "asc" }],
  price_desc: [{ price: "desc" }, { id: "asc" }],
}

export async function listProducts(query: CatalogueQuery, vehicleId: number | null): Promise<ProductList> {
  const fitOnly = query.fit === "1" && vehicleId !== null

  const filters: Prisma.ProductWhereInput[] = [{ isActive: true }]
  if (query.q) {
    filters.push({
      OR: [
        { name: { contains: query.q, mode: "insensitive" } },
        { description: { contains: query.q, mode: "insensitive" } },
      ],
    })
  }
  if (query.category) filters.push({ category: query.category })
  if (query.min !== undefined) filters.push({ price: { gte: query.min } })
  if (query.max !== undefined) filters.push({ price: { lte: query.max } })
  if (fitOnly) filters.push(fitsOnlyWhere(vehicleId))
  const where: Prisma.ProductWhereInput = { AND: filters }

  const total = await db.product.count({ where })
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(query.page, pageCount)

  const rows = await db.product.findMany({
    where,
    orderBy: orderBy[query.sort],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: { id: true, name: true, category: true, price: true, stock: true, imageUrl: true },
  })

  const fitSet = await getFitSet(vehicleId, rows.map((row) => row.id))
  const items = rows.map((row) => ({ ...row, fit: fitState(row.id, fitSet, vehicleId) }))

  return { items, total, page, pageCount, fitIgnored: query.fit === "1" && vehicleId === null }
}

export type CompatibleVehicle = {
  id: number
  type: "car" | "bike"
  brand: string
  model: string
  year: number
}

export type ProductDetail = {
  id: number
  name: string
  category: ProductCardData["category"]
  price: number
  stock: number
  imageUrl: string
  description: string
  isUniversal: boolean
  fit: FitState
  compatibleVehicles: CompatibleVehicle[]
}

// One product for its page. Hidden (inactive) products are treated as missing.
export async function getProduct(id: number, vehicleId: number | null): Promise<ProductDetail | null> {
  const row = await db.product.findFirst({
    where: { id, isActive: true },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      stock: true,
      imageUrl: true,
      description: true,
      isUniversal: true,
      fits: {
        select: { vehicle: { select: { id: true, type: true, brand: true, model: true, year: true } } },
      },
    },
  })
  if (!row) return null

  const { fits, ...product } = row
  const fitSet = await getFitSet(vehicleId, [product.id])
  const compatibleVehicles = fits
    .map((fit) => fit.vehicle)
    .sort(
      (a, b) =>
        a.type.localeCompare(b.type) ||
        a.brand.localeCompare(b.brand) ||
        a.model.localeCompare(b.model) ||
        a.year - b.year,
    )

  return { ...product, fit: fitState(product.id, fitSet, vehicleId), compatibleVehicles }
}
