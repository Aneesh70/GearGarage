import "server-only"

import { cache } from "react"
import { cookies } from "next/headers"

import { ApiError } from "@/lib/api/errors"
import { getSessionUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import type { VehicleSummary } from "@/lib/vehicle-label"
import type { VehicleType } from "@/lib/validation/garage"

// A visitor's chosen vehicle: the vehicle id only. It is not signed, so it is treated as
// untrusted and always checked against the vehicles table before use.
export const VEHICLE_COOKIE = "gg_vehicle"
const VEHICLE_COOKIE_DAYS = 30

const vehicleSelect = { id: true, type: true, brand: true, model: true, year: true } as const

export type GarageEntry = VehicleSummary & { isActive: boolean }

export type VehicleOptions =
  | { brands: string[] }
  | { models: string[] }
  | { years: { year: number; vehicleId: number }[] }

// The next dropdown level: brands for a type, models for a brand, years (with ids) for a model.
export async function getVehicleOptions(query: {
  type: VehicleType
  brand?: string
  model?: string
}): Promise<VehicleOptions> {
  const { type, brand, model } = query

  if (brand && model) {
    const rows = await db.vehicle.findMany({
      where: { type, brand, model },
      select: { id: true, year: true },
      orderBy: { year: "desc" },
    })
    return { years: rows.map((row) => ({ year: row.year, vehicleId: row.id })) }
  }
  if (brand) {
    const rows = await db.vehicle.findMany({
      where: { type, brand },
      select: { model: true },
      distinct: ["model"],
      orderBy: { model: "asc" },
    })
    return { models: rows.map((row) => row.model) }
  }
  const rows = await db.vehicle.findMany({
    where: { type },
    select: { brand: true },
    distinct: ["brand"],
    orderBy: { brand: "asc" },
  })
  return { brands: rows.map((row) => row.brand) }
}

// The user's garage in the order the vehicles were added.
export async function getGarage(userId: number): Promise<GarageEntry[]> {
  const rows = await db.userVehicle.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { isActive: true, vehicle: { select: vehicleSelect } },
  })
  return rows.map((row) => ({ ...row.vehicle, isActive: row.isActive }))
}

async function findVehicle(vehicleId: number): Promise<VehicleSummary | null> {
  return db.vehicle.findUnique({ where: { id: vehicleId }, select: vehicleSelect })
}

// The vehicle the store matches parts to: the logged-in user's active vehicle, or for a visitor
// the vehicle in the gg_vehicle cookie (checked against the table). Cached for one request.
export const getActiveVehicle = cache(async (): Promise<VehicleSummary | null> => {
  const user = await getSessionUser()
  if (user) {
    const active = await db.userVehicle.findFirst({
      where: { userId: user.id, isActive: true },
      select: { vehicle: { select: vehicleSelect } },
    })
    return active?.vehicle ?? null
  }

  const raw = (await cookies()).get(VEHICLE_COOKIE)?.value
  const id = Number(raw)
  if (!raw || !Number.isInteger(id) || id <= 0) return null
  return findVehicle(id)
})

export async function setVisitorVehicle(vehicleId: number): Promise<VehicleSummary> {
  const vehicle = await findVehicle(vehicleId)
  if (!vehicle) throw new ApiError("NOT_FOUND", "That vehicle does not exist")

  const jar = await cookies()
  jar.set(VEHICLE_COOKIE, String(vehicle.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: VEHICLE_COOKIE_DAYS * 24 * 60 * 60,
  })
  return vehicle
}

// Adds a vehicle to the garage. The first vehicle becomes the active one.
export async function addVehicleToGarage(userId: number, vehicleId: number): Promise<GarageEntry> {
  const vehicle = await findVehicle(vehicleId)
  if (!vehicle) throw new ApiError("NOT_FOUND", "That vehicle does not exist")

  return db.$transaction(async (tx) => {
    const already = await tx.userVehicle.findUnique({ where: { userId_vehicleId: { userId, vehicleId } } })
    if (already) throw new ApiError("CONFLICT", "Already in your garage")

    const count = await tx.userVehicle.count({ where: { userId } })
    const isActive = count === 0
    await tx.userVehicle.create({ data: { userId, vehicleId, isActive } })
    return { ...vehicle, isActive }
  })
}

// Makes one of the user's own vehicles active. The others are switched off first, because the
// database allows only one active vehicle per user.
export async function setActiveVehicle(userId: number, vehicleId: number): Promise<void> {
  await db.$transaction(async (tx) => {
    const owned = await tx.userVehicle.findUnique({ where: { userId_vehicleId: { userId, vehicleId } } })
    if (!owned) throw new ApiError("NOT_FOUND", "That vehicle is not in your garage")

    await tx.userVehicle.updateMany({ where: { userId, isActive: true }, data: { isActive: false } })
    await tx.userVehicle.update({
      where: { userId_vehicleId: { userId, vehicleId } },
      data: { isActive: true },
    })
  })
}

// Removes a vehicle. If it was the active one, the most recently added remaining vehicle takes over.
export async function removeVehicleFromGarage(userId: number, vehicleId: number): Promise<void> {
  await db.$transaction(async (tx) => {
    const owned = await tx.userVehicle.findUnique({ where: { userId_vehicleId: { userId, vehicleId } } })
    if (!owned) throw new ApiError("NOT_FOUND", "That vehicle is not in your garage")

    await tx.userVehicle.delete({ where: { userId_vehicleId: { userId, vehicleId } } })
    if (!owned.isActive) return

    const next = await tx.userVehicle.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } })
    if (next) {
      await tx.userVehicle.update({
        where: { userId_vehicleId: { userId, vehicleId: next.vehicleId } },
        data: { isActive: true },
      })
    }
  })
}

// On signup or login: the vehicle a visitor picked joins the account's garage and becomes active
// (their latest explicit choice), then the cookie is cleared. Never blocks the login.
export async function mergeVisitorVehicle(userId: number): Promise<void> {
  try {
    const jar = await cookies()
    const raw = jar.get(VEHICLE_COOKIE)?.value
    if (!raw) return
    jar.delete(VEHICLE_COOKIE)

    const vehicleId = Number(raw)
    if (!Number.isInteger(vehicleId) || vehicleId <= 0) return
    if (!(await findVehicle(vehicleId))) return

    await db.$transaction(async (tx) => {
      await tx.userVehicle.upsert({
        where: { userId_vehicleId: { userId, vehicleId } },
        create: { userId, vehicleId, isActive: false },
        update: {},
      })
      await tx.userVehicle.updateMany({ where: { userId, isActive: true }, data: { isActive: false } })
      await tx.userVehicle.update({
        where: { userId_vehicleId: { userId, vehicleId } },
        data: { isActive: true },
      })
    })
  } catch (error) {
    console.error("Could not merge the visitor vehicle:", error instanceof Error ? error.message : error)
  }
}
