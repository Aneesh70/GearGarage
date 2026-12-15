import * as z from "zod"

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

// What the browser sends to POST /api/checkout. No prices, totals, items or card details:
// the server reads those from the database (or never sees them at all).
export const checkoutSchema = addressSchema.extend({
  paymentMethod: z.enum(PAYMENT_METHODS, { error: "Choose Card or UPI" }),
})

export type AddressInput = z.infer<typeof addressSchema>
export type CheckoutInput = z.infer<typeof checkoutSchema>
