import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("react", () => ({ cache: <T,>(fn: T) => fn }))
const jar = vi.hoisted(() => ({ get: vi.fn(), delete: vi.fn() }))
vi.mock("next/headers", () => ({ cookies: async () => jar }))
vi.mock("@/lib/auth/session", () => ({ getSessionUser: vi.fn() }))

const tx = vi.hoisted(() => ({
  userVehicle: { findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), update: vi.fn(), delete: vi.fn(), upsert: vi.fn() },
}))
const vehicleTable = vi.hoisted(() => ({ findUnique: vi.fn() }))
vi.mock("@/lib/db", () => ({ db: { vehicle: vehicleTable, $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) } }))

import { mergeVisitorVehicle, removeVehicleFromGarage, setActiveVehicle } from "@/lib/vehicles"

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

describe("mergeVisitorVehicle", () => {
  const cookie = (value: string | undefined) => jar.get.mockReturnValue(value === undefined ? undefined : { value })

  it("adds the visitor's vehicle to the garage and makes it the active one, then clears the cookie", async () => {
    cookie("1")
    vehicleTable.findUnique.mockResolvedValue({ id: 1 })
    const order: string[] = []
    tx.userVehicle.upsert.mockImplementation(async () => void order.push("add"))
    tx.userVehicle.updateMany.mockImplementation(async () => void order.push("off"))
    tx.userVehicle.update.mockImplementation(async () => void order.push("on"))

    await mergeVisitorVehicle(5)

    expect(jar.delete).toHaveBeenCalledWith("gg_vehicle")
    expect(order).toEqual(["add", "off", "on"])
    expect(tx.userVehicle.upsert).toHaveBeenCalledWith({
      where: key(5, 1),
      create: { userId: 5, vehicleId: 1, isActive: false },
      update: {}, // a vehicle already in the garage is only activated, never duplicated
    })
    expect(tx.userVehicle.update).toHaveBeenCalledWith({ where: key(5, 1), data: { isActive: true } })
  })

  it("does nothing when there is no cookie", async () => {
    cookie(undefined)
    await mergeVisitorVehicle(5)
    expect(jar.delete).not.toHaveBeenCalled()
    expect(tx.userVehicle.upsert).not.toHaveBeenCalled()
  })

  it.each(["abc", "0", "-1", "1.5", ""])("ignores the forged cookie %j but still clears it", async (value) => {
    cookie(value)
    await mergeVisitorVehicle(5)
    if (value === "") expect(jar.delete).not.toHaveBeenCalled() // an empty cookie counts as no cookie
    else expect(jar.delete).toHaveBeenCalledWith("gg_vehicle")
    expect(tx.userVehicle.upsert).not.toHaveBeenCalled()
  })

  it("ignores a cookie for a vehicle that no longer exists", async () => {
    cookie("99999")
    vehicleTable.findUnique.mockResolvedValue(null)
    await mergeVisitorVehicle(5)
    expect(jar.delete).toHaveBeenCalledWith("gg_vehicle")
    expect(tx.userVehicle.upsert).not.toHaveBeenCalled()
  })

  it("never throws, so a database problem cannot block the login", async () => {
    cookie("1")
    vehicleTable.findUnique.mockRejectedValue(new Error("database down"))
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    await expect(mergeVisitorVehicle(5)).resolves.toBeUndefined()
  })
})
