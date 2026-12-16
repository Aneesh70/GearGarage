import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const tx = vi.hoisted(() => ({
  cartItem: { findMany: vi.fn(), deleteMany: vi.fn() },
  cartBundle: { deleteMany: vi.fn(), findMany: vi.fn() },
  order: { create: vi.fn() },
  product: { updateMany: vi.fn(), findUnique: vi.fn() },
}))
vi.mock("@/lib/db", () => ({ db: { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) } }))

import { formatOrderNumber, placeOrder } from "@/lib/orders"
import { INSTALLATION_FEE } from "@/lib/pricing"

describe("formatOrderNumber", () => {
  it.each([
    [1, "GG-1001"],
    [42, "GG-1042"],
    [9000, "GG-10000"],
  ])("order %i is %s", (id, expected) => {
    expect(formatOrderNumber(id)).toBe(expected)
  })
})

const address = { name: "Rohan Mehta", phone: "9876543210", address: "12 MG Road", city: "Pune", pincode: "411001", paymentMethod: "card" as const }

describe("placeOrder installation", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    tx.cartItem.findMany.mockResolvedValue([{ quantity: 2, product: { id: 5, name: "Mat", price: 500, stock: 10, isActive: true } }])
    tx.cartBundle.findMany.mockResolvedValue([])
    tx.order.create.mockResolvedValue({ id: 7 })
    tx.product.updateMany.mockResolvedValue({ count: 1 })
  })
  const created = () => tx.order.create.mock.calls[0][0].data

  it("adds the fixed fee to the total and saves the date as a calendar date", async () => {
    await placeOrder(1, { ...address, installation: true, installDate: "2026-12-22" })
    expect(created().installationFee).toBe(INSTALLATION_FEE)
    expect(created().subtotal).toBe(1000)
    expect(created().total).toBe(1000 + INSTALLATION_FEE)
    expect(created().installDate).toEqual(new Date("2026-12-22T00:00:00Z"))
  })
  it("has no fee and no date when installation is not chosen, even if a date arrives", async () => {
    await placeOrder(1, { ...address, installation: false, installDate: "2026-12-22" })
    expect(created().installationFee).toBe(0)
    expect(created().total).toBe(1000)
    expect(created().installDate).toBeNull()
  })
})

describe("placeOrder bundle saving", () => {
  const set = (items: { id: number; price: number; quantity: number }[]) => [
    {
      quantity: 1,
      bundle: { id: 1, name: "Pack", bundlePrice: 1500, items: items.map((i) => ({ quantity: 1, product: { id: i.id, price: i.price } })) },
    },
  ]
  const line = (id: number, price: number) => ({ quantity: 1, product: { id, name: `P${id}`, price, stock: 10, isActive: true } })
  const created = () => tx.order.create.mock.calls[0][0].data

  beforeEach(() => {
    vi.resetAllMocks()
    tx.order.create.mockResolvedValue({ id: 8 })
    tx.product.updateMany.mockResolvedValue({ count: 1 })
  })

  it("stores the saving as the discount and takes it off the total", async () => {
    tx.cartItem.findMany.mockResolvedValue([line(1, 1000), line(2, 800)])
    tx.cartBundle.findMany.mockResolvedValue(set([{ id: 1, price: 1000, quantity: 1 }, { id: 2, price: 800, quantity: 1 }]))
    await placeOrder(1, { ...address, installation: false })
    expect(created().subtotal).toBe(1800)
    expect(created().discount).toBe(300)
    expect(created().total).toBe(1500)
  })
  it("adds installation on top of the discounted total", async () => {
    tx.cartItem.findMany.mockResolvedValue([line(1, 1000), line(2, 800)])
    tx.cartBundle.findMany.mockResolvedValue(set([{ id: 1, price: 1000, quantity: 1 }, { id: 2, price: 800, quantity: 1 }]))
    await placeOrder(1, { ...address, installation: true, installDate: "2026-12-22" })
    expect(created().total).toBe(1500 + INSTALLATION_FEE)
  })
  it("gives no discount when an item of the bundle is no longer in the cart", async () => {
    tx.cartItem.findMany.mockResolvedValue([line(1, 1000)])
    tx.cartBundle.findMany.mockResolvedValue(set([{ id: 1, price: 1000, quantity: 1 }, { id: 2, price: 800, quantity: 1 }]))
    await placeOrder(1, { ...address, installation: false })
    expect(created().discount).toBe(0)
    expect(created().total).toBe(1000)
  })
  it("has no discount when no bundle was added, and clears the remembered bundles", async () => {
    tx.cartItem.findMany.mockResolvedValue([line(1, 1000)])
    tx.cartBundle.findMany.mockResolvedValue([])
    await placeOrder(1, { ...address, installation: false })
    expect(created().discount).toBe(0)
    expect(tx.cartBundle.deleteMany).toHaveBeenCalledWith({ where: { userId: 1 } })
  })
})
