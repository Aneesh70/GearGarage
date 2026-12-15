import { NextResponse } from "next/server"

import { ApiError, handle } from "@/lib/api/errors"
import { getProduct } from "@/lib/products"
import { getActiveVehicle } from "@/lib/vehicles"
import { positiveIdSchema } from "@/lib/validation/garage"

// One product with its compatible vehicles and the fit state for the active vehicle. Public.
// Reads: products, product_fits, vehicles. A hidden product answers 404.
export const GET = handle(async (_request: Request, context: RouteContext<"/api/products/[id]">) => {
  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Product not found")

  const vehicle = await getActiveVehicle()
  const product = await getProduct(id.data, vehicle?.id ?? null)
  if (!product) throw new ApiError("NOT_FOUND", "Product not found")

  return NextResponse.json({ product })
})
