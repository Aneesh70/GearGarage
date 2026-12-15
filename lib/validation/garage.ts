import * as z from "zod"

export const VEHICLE_TYPES = ["car", "bike"] as const

export const positiveIdSchema = z.coerce
  .number({ error: "Choose a vehicle" })
  .int("Choose a vehicle")
  .positive("Choose a vehicle")

export const vehicleIdSchema = positiveIdSchema

// Query string of GET /api/vehicles: each dropdown level needs the choices above it.
export const vehicleQuerySchema = z
  .object({
    type: z.enum(VEHICLE_TYPES, { error: "Type must be car or bike" }),
    brand: z.string().trim().min(1).max(80).optional(),
    model: z.string().trim().min(1).max(80).optional(),
  })
  .refine((q) => !q.model || q.brand, { message: "Choose a brand before a model", path: ["brand"] })

// Body of POST /api/garage and POST /api/vehicle-choice.
export const vehicleBodySchema = z.object({ vehicleId: vehicleIdSchema })

export type VehicleType = (typeof VEHICLE_TYPES)[number]
