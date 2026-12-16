import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("react", () => ({ cache: <T,>(fn: T) => fn }))
vi.mock("next/headers", () => ({ cookies: vi.fn() }))
vi.mock("@/lib/auth/session", () => ({ getSessionUser: vi.fn() }))

const tx = vi.hoisted(() => ({
  userVehicle: { findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
}))
vi.mock("@/lib/db", () => ({ db: { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) } }))

import { removeVehicleFromGarage, setActiveVehicle } from "@/lib/vehicles"

const key = (userId: number, vehicleId: number) => ({ userId_vehicleId: { userId, vehicleId } })

beforeEach(() => vi.resetAllMocks())

describe("setActiveVehicle", () => {
  it("switches the other vehicles off before switching the chosen one on", async () => {
    tx.userVehicle.findUnique.mockResolvedValue({ isActive: false })
    const order: string[] = []
    tx.userVehicle.updateMany.mockImplementation(async () => void order.push("off"))
    tx.userVehicle.update.mockImplementation(async () => void order.push("on"))

    await setActiveVehicle(1, 9)

    expect(order).toEqual(["off", "on"]) // the database allows only one active vehicle per user
    expect(tx.userVehicle.updateMany).toHaveBeenCalledWith({ where: { userId: 1, isActive: true }, data: { isActive: false } })
    expect(tx.userVehicle.update).toHaveBeenCalledWith({ where: key(1, 9), data: { isActive: true } })
  })

  it("refuses a vehicle that is not in the user's own garage and changes nothing", async () => {
    tx.userVehicle.findUnique.mockResolvedValue(null)
    await expect(setActiveVehicle(1, 3)).rejects.toMatchObject({ code: "NOT_FOUND" })
    expect(tx.userVehicle.findUnique).toHaveBeenCalledWith({ where: key(1, 3) })
    expect(tx.userVehicle.updateMany).not.toHaveBeenCalled()
    expect(tx.userVehicle.update).not.toHaveBeenCalled()
  })
})

describe("removeVehicleFromGarage", () => {
  it("promotes the most recently added remaining vehicle when the active one is removed", async () => {
    tx.userVehicle.findUnique.mockResolvedValue({ isActive: true })
    tx.userVehicle.findFirst.mockResolvedValue({ vehicleId: 9 })

    await removeVehicleFromGarage(1, 4)

    expect(tx.userVehicle.delete).toHaveBeenCalledWith({ where: key(1, 4) })
    expect(tx.userVehicle.findFirst).toHaveBeenCalledWith({ where: { userId: 1 }, orderBy: { createdAt: "desc" } })
    expect(tx.userVehicle.update).toHaveBeenCalledWith({ where: key(1, 9), data: { isActive: true } })
  })

  it("leaves the active vehicle alone when an inactive one is removed", async () => {
    tx.userVehicle.findUnique.mockResolvedValue({ isActive: false })
    await removeVehicleFromGarage(1, 9)
    expect(tx.userVehicle.delete).toHaveBeenCalledWith({ where: key(1, 9) })
    expect(tx.userVehicle.findFirst).not.toHaveBeenCalled()
    expect(tx.userVehicle.update).not.toHaveBeenCalled()
  })

  it("leaves no active vehicle when the last one is removed", async () => {
    tx.userVehicle.findUnique.mockResolvedValue({ isActive: true })
    tx.userVehicle.findFirst.mockResolvedValue(null)
    await removeVehicleFromGarage(1, 9)
    expect(tx.userVehicle.update).not.toHaveBeenCalled()
  })

  it("refuses a vehicle that is not in the user's own garage and deletes nothing", async () => {
    tx.userVehicle.findUnique.mockResolvedValue(null)
    await expect(removeVehicleFromGarage(1, 3)).rejects.toMatchObject({ code: "NOT_FOUND" })
    expect(tx.userVehicle.delete).not.toHaveBeenCalled()
  })
})
