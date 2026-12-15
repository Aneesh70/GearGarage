import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { VEHICLE_CHOICE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { setVisitorVehicle } from "@/lib/vehicles"
import { vehicleBodySchema } from "@/lib/validation/garage"

// A visitor picks a vehicle; it is remembered in a cookie until they sign up or log in.
// Public. Reads: vehicles. Writes: the gg_vehicle cookie only.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  rateLimit(request, "vehicle-choice", VEHICLE_CHOICE_LIMIT)

  const parsed = vehicleBodySchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  const vehicle = await setVisitorVehicle(parsed.data.vehicleId)
  return NextResponse.json({ vehicle })
})
