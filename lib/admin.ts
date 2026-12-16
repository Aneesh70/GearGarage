import "server-only"

import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"
import { ORDER_DETAIL_SELECT } from "@/lib/orders"
import { nextStatus, type OrderStatus } from "@/lib/order-status"
import { ADMIN_LIST_LIMIT, type ProductInput } from "@/lib/validation/admin"
import type { BundleInput } from "@/lib/validation/bundles"
import { setSaving } from "@/lib/pricing"
import type { VehicleType } from "@/lib/validation/garage"

// ---------- Products (tables: products, product_fits) ----------

export async function listAdminProducts(search?: string) {
  return db.product.findMany({
    where: search ? { name: { contains: search, mode: "insensitive" } } : undefined,
    orderBy: { id: "desc" },
    take: ADMIN_LIST_LIMIT,
    select: { id: true, name: true, category: true, price: true, stock: true, imageUrl: true, isActive: true, isUniversal: true },
  })
}

export async function getAdminProduct(id: number) {
  const product = await db.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      stock: true,
      imageUrl: true,
      description: true,
      isUniversal: true,
      isActive: true,
      fits: { select: { vehicleId: true } },
    },
  })
  if (!product) return null
  const { fits, ...rest } = product
  return { ...rest, vehicleIds: fits.map((fit) => fit.vehicleId) }
}

// Creates (id = null) or updates a product and replaces its fit rows in one transaction.
// Fit lives only in product_fits; a universal product keeps no rows.
export async function saveProduct(id: number | null, input: ProductInput): Promise<number> {
  const { vehicleIds, ...fields } = input
  const ids = input.isUniversal ? [] : [...new Set(vehicleIds)]

  return db.$transaction(async (tx) => {
    if (ids.length > 0) {
      const found = await tx.vehicle.count({ where: { id: { in: ids } } })
      if (found !== ids.length) {
        throw new ApiError("VALIDATION", "One of the chosen vehicles does not exist", {
          fields: { vehicleIds: "One of the chosen vehicles does not exist" },
        })
      }
    }

    let productId: number
    if (id === null) {
      productId = (await tx.product.create({ data: fields, select: { id: true } })).id
    } else {
      if (!(await tx.product.findUnique({ where: { id }, select: { id: true } }))) {
        throw new ApiError("NOT_FOUND", "Product not found")
      }
      await tx.product.update({ where: { id }, data: fields })
      productId = id
      await tx.productFit.deleteMany({ where: { productId } })
    }

    if (ids.length > 0) {
      await tx.productFit.createMany({ data: ids.map((vehicleId) => ({ productId, vehicleId })) })
    }
    return productId
  })
}

export async function setProductActive(id: number, isActive: boolean): Promise<void> {
  const result = await db.product.updateMany({ where: { id }, data: { isActive } })
  if (result.count === 0) throw new ApiError("NOT_FOUND", "Product not found")
}

// A product that has orders is hidden, never deleted (its order history must stay intact).
export async function deleteProduct(id: number): Promise<{ hidden: boolean }> {
  if (!(await db.product.findUnique({ where: { id }, select: { id: true } }))) {
    throw new ApiError("NOT_FOUND", "Product not found")
  }
  if ((await db.orderItem.count({ where: { productId: id } })) === 0) {
    try {
      await db.product.delete({ where: { id } })
      return { hidden: false }
    } catch {
      // An order arrived between the check and the delete: fall through and hide it instead.
    }
  }
  await db.product.update({ where: { id }, data: { isActive: false } })
  return { hidden: true }
}

// ---------- Vehicles (table: vehicles) ----------

export async function listVehicles() {
  return db.vehicle.findMany({
    orderBy: [{ type: "asc" }, { brand: "asc" }, { model: "asc" }, { year: "asc" }],
    select: { id: true, type: true, brand: true, model: true, year: true },
  })
}

export async function createVehicle(input: { type: VehicleType; brand: string; model: string; year: number }) {
  const same = {
    type: input.type,
    year: input.year,
    brand: { equals: input.brand, mode: "insensitive" as const },
    model: { equals: input.model, mode: "insensitive" as const },
  }
  const conflict = () => new ApiError("CONFLICT", "This vehicle already exists", { fields: { model: "This vehicle already exists" } })

  if (await db.vehicle.findFirst({ where: same, select: { id: true } })) throw conflict()
  try {
    return await db.vehicle.create({ data: input, select: { id: true, type: true, brand: true, model: true, year: true } })
  } catch (error) {
    // The unique index caught a duplicate created at the same moment.
    if (await db.vehicle.findFirst({ where: same, select: { id: true } })) throw conflict()
    throw error
  }
}

// ---------- Orders (tables: orders, order_items; all users) ----------

export async function listAllOrders(status?: OrderStatus) {
  return db.order.findMany({
    where: status ? { status } : undefined,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: ADMIN_LIST_LIMIT,
    select: { id: true, createdAt: true, total: true, status: true, user: { select: { name: true } } },
  })
}

export async function getAdminOrder(id: number) {
  return db.order.findUnique({ where: { id }, select: { ...ORDER_DETAIL_SELECT, user: { select: { name: true } } } })
}

// Forward moves only, one step at a time. The update is guarded by the status we read, so two
// admins clicking together cannot skip a step.
export async function advanceOrderStatus(id: number, to: OrderStatus): Promise<OrderStatus> {
  const order = await db.order.findUnique({ where: { id }, select: { status: true } })
  if (!order) throw new ApiError("NOT_FOUND", "Order not found")

  const allowed = nextStatus(order.status)
  if (to !== allowed) {
    throw new ApiError(
      "VALIDATION",
      allowed ? `This order is ${order.status}; it can only move to ${allowed}` : "This order is already delivered",
      { fields: { status: "Status can only move forward one step" } },
    )
  }
  const result = await db.order.updateMany({ where: { id, status: order.status }, data: { status: to } })
  if (result.count === 0) throw new ApiError("CONFLICT", "The order status just changed. Reload and try again.")
  return to
}

// ---------- Bundles (tables: bundles, bundle_items) ----------

export async function listAdminBundles() {
  const rows = await db.bundle.findMany({
    orderBy: { id: "desc" },
    take: ADMIN_LIST_LIMIT,
    select: { id: true, name: true, bundlePrice: true, isActive: true, items: { select: { quantity: true, product: { select: { id: true, name: true, price: true } } } } },
  })
  return rows.map((row) => {
    const items = row.items.map((item) => ({ productId: item.product.id, name: item.product.name, price: item.product.price, quantity: item.quantity }))
    const itemTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    return { id: row.id, name: row.name, price: row.bundlePrice, isActive: row.isActive, items, itemTotal, saving: setSaving({ price: row.bundlePrice, items }) }
  })
}

export async function getAdminBundle(id: number) {
  const row = await db.bundle.findUnique({
    where: { id },
    select: { id: true, name: true, bundlePrice: true, isActive: true, items: { select: { productId: true, quantity: true } } },
  })
  if (!row) return null
  return { id: row.id, name: row.name, price: row.bundlePrice, isActive: row.isActive, items: row.items.sort((a, b) => a.productId - b.productId) }
}

// The products an admin can put in a bundle (active ones, with the price the saving is based on).
export async function listBundleProductChoices() {
  return db.product.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, price: true } })
}

// Creates (id = null) or updates a bundle and replaces its items in one transaction. Every item must
// be an active product, and the price must be below what the items cost on their own (the browser
// sends neither the total nor the saving). Writes: bundles, bundle_items.
export async function saveBundle(id: number | null, input: BundleInput): Promise<number> {
  return db.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: input.items.map((item) => item.productId) }, isActive: true },
      select: { id: true, price: true },
    })
    if (products.length !== input.items.length) {
      throw new ApiError("VALIDATION", "Every item must be an existing, active product", {
        fields: { items: "Every item must be an existing, active product" },
      })
    }
    const price = new Map(products.map((product) => [product.id, product.price]))
    const itemTotal = input.items.reduce((sum, item) => sum + price.get(item.productId)! * item.quantity, 0)
    if (input.price >= itemTotal) {
      const message = `Bundle price must be lower than the item total (Rs ${itemTotal})`
      throw new ApiError("VALIDATION", message, { fields: { price: message } })
    }

    const data = { name: input.name, bundlePrice: input.price, isActive: input.isActive }
    let bundleId: number
    if (id === null) {
      bundleId = (await tx.bundle.create({ data, select: { id: true } })).id
    } else {
      if (!(await tx.bundle.findUnique({ where: { id }, select: { id: true } }))) throw new ApiError("NOT_FOUND", "Bundle not found")
      await tx.bundle.update({ where: { id }, data })
      bundleId = id
      await tx.bundleItem.deleteMany({ where: { bundleId } })
    }
    await tx.bundleItem.createMany({ data: input.items.map((item) => ({ bundleId, productId: item.productId, quantity: item.quantity })) })
    return bundleId
  })
}

export async function setBundleActive(id: number, isActive: boolean): Promise<void> {
  const result = await db.bundle.updateMany({ where: { id }, data: { isActive } })
  if (result.count === 0) throw new ApiError("NOT_FOUND", "Bundle not found")
}

// Orders never point at a bundle (they store the saving as `discount`), so a bundle can be deleted
// outright; carts that held it lose the reminder (cascade) but keep their item lines.
export async function deleteBundle(id: number): Promise<void> {
  const result = await db.bundle.deleteMany({ where: { id } })
  if (result.count === 0) throw new ApiError("NOT_FOUND", "Bundle not found")
}
