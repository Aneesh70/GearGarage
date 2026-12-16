import * as z from "zod"

import { todayInKolkata } from "@/lib/format"

export const PAYMENT_METHODS = ["card", "upi"] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

// Address rules from docs/design/05, section 5. Shared by the form and the route handler.
export const addressSchema = z.object({
  name: z.string().trim().min(2, "Name must be 2 to 80 characters").max(80, "Name must be 2 to 80 characters"),
  phone: z.string().trim().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
  address: z
    .string()
    .trim()
    .min(3, "Address must be 3 to 200 characters")
    .max(200, "Address must be 3 to 200 characters"),
  city: z.string().trim().min(2, "City must be 2 to 60 characters").max(60, "City must be 2 to 60 characters"),
  pincode: z.string().trim().regex(/^\d{6}$/, "Pincode must be exactly 6 digits"),
})

// The newest installation date accepted, counted from today in India.
export const INSTALL_MAX_DAYS_AHEAD = 90

const DAY_MS = 24 * 60 * 60 * 1000

// "YYYY-MM-DD" that really exists on the calendar (rejects 2026-02-30).
function parseDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const ms = Date.parse(`${value}T00:00:00Z`)
  return Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== value ? null : ms
}

// The error for the installation date, or null when it is fine (or not needed). Shared by the form
// and the route handler. A date is only checked when installation is chosen.
export function installDateError(
  values: { installation?: boolean; installDate?: string },
  now: Date = new Date(),
): string | null {
  if (!values.installation) return null
  const date = values.installDate?.trim() ?? ""
  if (!date) return "Choose an installation date"
  const chosen = parseDay(date)
  if (chosen === null) return "Choose a valid date"
  const today = parseDay(todayInKolkata(now))!
  if (chosen < today) return "The installation date cannot be in the past"
  if (chosen > today + INSTALL_MAX_DAYS_AHEAD * DAY_MS) return `Choose a date within the next ${INSTALL_MAX_DAYS_AHEAD} days`
  return null
}

// What the browser sends to POST /api/checkout. No prices, totals, items, fees or card details:
// the server reads those from the database (or never sees them at all). The installation fee is
// decided by the server from the `installation` flag alone.
export const checkoutFields = addressSchema.extend({
  paymentMethod: z.enum(PAYMENT_METHODS, { error: "Choose Card or UPI" }),
  installation: z.boolean({ error: "Invalid installation choice" }).default(false),
  installDate: z.string().optional(),
  // Only the code: the server works out what it is worth.
  couponCode: z.string().trim().max(40, "That code is too long").optional(),
})

export const checkoutSchema = checkoutFields.superRefine((values, context) => {
  const message = installDateError(values)
  if (message) context.addIssue({ code: "custom", path: ["installDate"], message })
})

export type AddressInput = z.infer<typeof addressSchema>
export type CheckoutInput = z.infer<typeof checkoutSchema>
