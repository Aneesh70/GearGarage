import "server-only"

import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"
import { ORDER_DETAIL_SELECT } from "@/lib/orders"
import { nextStatus, type OrderStatus } from "@/lib/order-status"
import { ADMIN_LIST_LIMIT, type ProductInput } from "@/lib/validation/admin"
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
