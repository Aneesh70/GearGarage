import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { requireUserApi } from "@/lib/auth/guards"
import { GeocodeError, reverseGeocode } from "@/lib/geocode"
import { GEOCODE_LIMIT, rateLimit } from "@/lib/rate-limit"
import { geocodeQuerySchema } from "@/lib/validation/geocode"

// "Use my location" (S-6): turns a position into a city and pincode through OpenStreetMap Nominatim.
// Logged-in users only and rate limited. Nothing is stored; only the kind of failure is logged.
export const GET = handle(async (request: Request) => {
  await requireUserApi()
  rateLimit(request, "geocode", GEOCODE_LIMIT)

  const query = geocodeQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
  if (!query.success) throw validationError(query.error)

  try {
    return NextResponse.json(await reverseGeocode(query.data.lat, query.data.lon))
  } catch (error) {
    if (error instanceof GeocodeError && error.kind === "not-found") {
      throw new ApiError("NOT_FOUND", "We could not work out an address for this location")
    }
    console.error("Geocoding failed:", error instanceof GeocodeError ? error.kind : "unexpected")
    throw new ApiError("SERVER_ERROR", "We could not look up your address. Please type your city and pincode.")
  }
})
