import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { createVehicle, listVehicles } from "@/lib/admin"
import { requireAdminApi } from "@/lib/auth/guards"
import { ADMIN_WRITE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { vehicleSchema } from "@/lib/validation/admin"

// Every vehicle row. Reads: vehicles.
export const GET = handle(async () => {
  await requireAdminApi()
  return NextResponse.json({ vehicles: await listVehicles() })
})

// Adds a vehicle; the same type, brand, model and year again is a 409. Writes: vehicles.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "admin-write", ADMIN_WRITE_LIMIT)
  const parsed = vehicleSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  return NextResponse.json({ vehicle: await createVehicle(parsed.data) }, { status: 201 })
})
