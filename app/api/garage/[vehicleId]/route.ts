import { NextResponse } from "next/server"
import * as z from "zod"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { removeVehicleFromGarage, setActiveVehicle } from "@/lib/vehicles"
import { vehicleIdSchema } from "@/lib/validation/garage"

const activateSchema = z.object({ isActive: z.literal(true, { error: "Only isActive: true is supported" }) })

async function readVehicleId(context: RouteContext<"/api/garage/[vehicleId]">): Promise<number> {
  const parsed = vehicleIdSchema.safeParse((await context.params).vehicleId)
  if (!parsed.success) throw validationError(parsed.error)
  return parsed.data
}

// Makes a vehicle in the user's garage the active one. Writes: user_vehicles.
export const PATCH = handle(async (request: Request, context: RouteContext<"/api/garage/[vehicleId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  const vehicleId = await readVehicleId(context)

  const body = activateSchema.safeParse(await readJson(request))
  if (!body.success) throw validationError(body.error)

  await setActiveVehicle(user.id, vehicleId)
  return NextResponse.json({ ok: true })
})

// Removes a vehicle from the user's garage. Writes: user_vehicles.
export const DELETE = handle(async (request: Request, context: RouteContext<"/api/garage/[vehicleId]">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  const vehicleId = await readVehicleId(context)

  await removeVehicleFromGarage(user.id, vehicleId)
  return NextResponse.json({ ok: true })
})
