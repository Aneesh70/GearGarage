import { NextResponse } from "next/server"

import { handle, validationError } from "@/lib/api/errors"
import { listProducts } from "@/lib/products"
import { getActiveVehicle } from "@/lib/vehicles"
import { catalogueQuerySchema } from "@/lib/validation/catalogue"

// The catalogue as JSON, with the same filters as the page URL. Public.
// Reads: products, product_fits (only active products are returned).
export const GET = handle(async (request: Request) => {
  const params = Object.fromEntries(new URL(request.url).searchParams)
  const parsed = catalogueQuerySchema.safeParse(params)
  if (!parsed.success) throw validationError(parsed.error)

  const vehicle = await getActiveVehicle()
  return NextResponse.json(await listProducts(parsed.data, vehicle?.id ?? null))
})
