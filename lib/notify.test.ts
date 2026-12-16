import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const db = vi.hoisted(() => ({
  product: { findFirst: vi.fn() },
  notifyRequest: { findUnique: vi.fn(), create: vi.fn() },
}))
vi.mock("@/lib/db", () => ({ db }))

import { requestNotify } from "@/lib/notify"

beforeEach(() => {
  vi.resetAllMocks()
  db.product.findFirst.mockResolvedValue({ stock: 0 })
  db.notifyRequest.findUnique.mockResolvedValue(null)
  db.notifyRequest.create.mockResolvedValue({})
})

describe("requestNotify", () => {
  it("saves one row for the shopper and the sold-out product", async () => {
    expect(await requestNotify(7, 16)).toEqual({ created: true })
    expect(db.product.findFirst).toHaveBeenCalledWith({ where: { id: 16, isActive: true }, select: { stock: true } })
    expect(db.notifyRequest.create).toHaveBeenCalledWith({ data: { userId: 7, productId: 16 } })
  })
  it("treats asking again as fine, without a second row", async () => {
    db.notifyRequest.findUnique.mockResolvedValue({ userId: 7 })
    expect(await requestNotify(7, 16)).toEqual({ created: false })
    expect(db.notifyRequest.create).not.toHaveBeenCalled()
  })
  it("treats two clicks at once as one request", async () => {
    db.notifyRequest.create.mockRejectedValue(Object.assign(new Error("duplicate"), { code: "P2002" }))
    expect(await requestNotify(7, 16)).toEqual({ created: false })
  })
  it("passes on any other database error", async () => {
    db.notifyRequest.create.mockRejectedValue(new Error("database down"))
    await expect(requestNotify(7, 16)).rejects.toThrow("database down")
  })
  it("refuses a product that is in stock", async () => {
    db.product.findFirst.mockResolvedValue({ stock: 3 })
    await expect(requestNotify(7, 11)).rejects.toMatchObject({ code: "CONFLICT" })
    expect(db.notifyRequest.create).not.toHaveBeenCalled()
  })
  it("refuses a hidden or missing product", async () => {
    db.product.findFirst.mockResolvedValue(null)
    await expect(requestNotify(7, 999)).rejects.toMatchObject({ code: "NOT_FOUND" })
    expect(db.notifyRequest.create).not.toHaveBeenCalled()
  })
})
