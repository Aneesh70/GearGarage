import { describe, expect, it } from "vitest"

import { resolveVehicleFromText, type KnownVehicle } from "@/lib/ai/resolve-vehicle"

const vehicles: KnownVehicle[] = [
  { id: 1, brand: "Maruti Suzuki", model: "Swift", year: 2022 },
  { id: 2, brand: "Maruti Suzuki", model: "Swift", year: 2019 },
  { id: 3, brand: "Hyundai", model: "i20", year: 2021 },
  { id: 4, brand: "Bajaj", model: "Pulsar 150", year: 2021 },
  { id: 5, brand: "Honda", model: "Activa 6G", year: 2020 },
  { id: 6, brand: "Maruti Suzuki", model: "Swift Dzire", year: 2022 },
]

describe("resolveVehicleFromText", () => {
  it("finds one vehicle from model and year", () => {
    expect(resolveVehicleFromText("Will this fit a 2022 Swift?", vehicles.slice(0, 5))?.id).toBe(1)
    expect(resolveVehicleFromText("does it suit my hyundai i20 2021", vehicles)?.id).toBe(3)
  })
  it("matches a multi-word model, and its first word alone when that is unique", () => {
    expect(resolveVehicleFromText("fit for Pulsar 150 2021?", vehicles)?.id).toBe(4)
    expect(resolveVehicleFromText("will it work on a 2021 pulsar", vehicles)?.id).toBe(4)
  })
  it("returns null when the year is missing and several years exist", () => {
    expect(resolveVehicleFromText("Will this fit a Swift?", vehicles.slice(0, 5))).toBeNull()
  })
  it("returns null when the year does not exist or two years are mentioned", () => {
    expect(resolveVehicleFromText("a 2015 Swift", vehicles)).toBeNull()
    expect(resolveVehicleFromText("a 2019 or 2022 Swift", vehicles.slice(0, 5))).toBeNull()
  })
  it("returns null when no vehicle is named", () => {
    expect(resolveVehicleFromText("Is this waterproof?", vehicles)).toBeNull()
    expect(resolveVehicleFromText("", vehicles)).toBeNull()
  })
  it("prefers the longest model name (Swift Dzire is not Swift)", () => {
    expect(resolveVehicleFromText("2022 Swift Dzire cover", vehicles)?.id).toBe(6)
  })
})
