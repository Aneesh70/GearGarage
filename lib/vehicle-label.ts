export type VehicleSummary = {
  id: number
  type: "car" | "bike"
  brand: string
  model: string
  year: number
}

// "Maruti Suzuki Swift 2022"
export function vehicleLabel(v: Pick<VehicleSummary, "brand" | "model" | "year">): string {
  return `${v.brand} ${v.model} ${v.year}`
}

// "Swift 2022": short enough for the header chip.
export function vehicleShortLabel(v: Pick<VehicleSummary, "model" | "year">): string {
  return `${v.model} ${v.year}`
}
