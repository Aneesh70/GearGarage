import * as z from "zod"

// Query of GET /api/geocode. Plain decimals only (no exponents, no empty strings), because the value
// is passed on to an outside service.
const decimal = /^-?\d{1,3}(\.\d{1,10})?$/

const coordinate = (name: string, limit: number) =>
  z
    .string({ error: `Send ${name} as a number` })
    .regex(decimal, `Send ${name} as a plain number`)
    .transform(Number)
    .refine((value) => Math.abs(value) <= limit, `${name} must be between -${limit} and ${limit}`)

export const geocodeQuerySchema = z.object({
  lat: coordinate("lat", 90),
  lon: coordinate("lon", 180),
})
