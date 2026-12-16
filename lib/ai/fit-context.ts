import "server-only"

import type { KnownVehicle } from "@/lib/ai/resolve-vehicle"
import { db } from "@/lib/db"

export type FitContext = {
  product: { id: number; name: string; isUniversal: boolean; fitList: string[] }
  vehicles: KnownVehicle[]
  savedVehicle: KnownVehicle | null
}

// Everything the fit checker needs from the database: the active product with the lines of its
// fit list, every vehicle (to recognise one typed in a question), and the pre-filled saved vehicle.
export async function loadFitContext(productId: number, savedVehicleId: number | undefined): Promise<FitContext | null> {
  const product = await db.product.findFirst({
    where: { id: productId, isActive: true },
    select: {
      id: true,
      name: true,
      isUniversal: true,
      fits: { select: { vehicle: { select: { type: true, brand: true, model: true, year: true } } } },
    },
  })
  if (!product) return null

  const vehicles = await db.vehicle.findMany({ select: { id: true, brand: true, model: true, year: true } })
  const fitList = product.fits
    .map(({ vehicle }) => `${vehicle.type === "car" ? "Car" : "Bike"}: ${vehicle.brand} ${vehicle.model} ${vehicle.year}`)
    .sort()

  return {
    product: { id: product.id, name: product.name, isUniversal: product.isUniversal, fitList },
    vehicles,
    savedVehicle: vehicles.find((vehicle) => vehicle.id === savedVehicleId) ?? null,
  }
}
