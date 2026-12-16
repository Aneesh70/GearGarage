import { NextResponse } from "next/server"

import { handle } from "@/lib/api/errors"
import { listBundles } from "@/lib/bundles"
import { getActiveVehicle } from "@/lib/vehicles"

// Active bundles with the saving and the fit tag for the active vehicle. Public.
// Reads: bundles, bundle_items, products, product_fits.
export const GET = handle(async () => {
  const vehicle = await getActiveVehicle()
  return NextResponse.json({ bundles: await listBundles(vehicle?.id ?? null) })
})
