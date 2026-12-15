import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { getVehicleOptions } from "@/lib/vehicles"
import { vehicleQuerySchema } from "@/lib/validation/garage"

// The next dropdown level of the vehicle chooser. Public. Reads: vehicles.
export const GET = handle(async (request: Request) => {
  const params = new URL(request.url).searchParams
  const parsed = vehicleQuerySchema.safeParse({
    type: params.get("type") ?? undefined,
    brand: params.get("brand") ?? undefined,
    model: params.get("model") ?? undefined,
  })
  if (!parsed.success) throw validationError(parsed.error)

  return NextResponse.json(await getVehicleOptions(parsed.data))
})
