import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { addVehicleToGarage, getGarage } from "@/lib/vehicles"
import { vehicleBodySchema } from "@/lib/validation/garage"

// The logged-in user's garage. Reads: user_vehicles, vehicles (always filtered by the session user).
export const GET = handle(async () => {
  const user = await requireUserApi()
  return NextResponse.json({ vehicles: await getGarage(user.id) })
})

// Adds a vehicle to the garage; the first one becomes active. Writes: user_vehicles.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  const user = await requireUserApi()

  const parsed = vehicleBodySchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  const vehicle = await addVehicleToGarage(user.id, parsed.data.vehicleId)
  return NextResponse.json({ vehicle }, { status: 201 })
})
