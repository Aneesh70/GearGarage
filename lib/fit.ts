import { db } from "@/lib/db"

// The only place that decides whether a product fits a vehicle (docs/design/05, section 7).
// A product fits when it is universal or a product_fits row links it to the vehicle.

export type FitState = "fits" | "no-fit" | "unknown"

// Prisma `where` for "Fits my vehicle only"; combine with the other filters using AND.
export function fitsOnlyWhere(vehicleId: number) {
  return { OR: [{ isUniversal: true }, { fits: { some: { vehicleId } } }] }
}

// One query for a whole list: the ids (among productIds) that fit the vehicle.
export async function getFitSet(vehicleId: number | null, productIds: number[]): Promise<Set<number>> {
  if (vehicleId === null || productIds.length === 0) return new Set()
  const rows = await db.product.findMany({
    where: { id: { in: productIds }, ...fitsOnlyWhere(vehicleId) },
    select: { id: true },
  })
  return new Set(rows.map((row) => row.id))
}

// With no vehicle there is nothing to compare, so the state is "unknown" (no tag, no warning).
export function fitState(productId: number, fitSet: Set<number>, vehicleId: number | null): FitState {
  if (vehicleId === null) return "unknown"
  return fitSet.has(productId) ? "fits" : "no-fit"
}

// A bundle fits only if every item fits; one misfit makes it "no-fit". Price and stock play no part.
export function bundleFitState(itemProductIds: number[], fitSet: Set<number>, vehicleId: number | null): FitState {
  if (vehicleId === null) return "unknown"
  return itemProductIds.every((id) => fitSet.has(id)) ? "fits" : "no-fit"
}
