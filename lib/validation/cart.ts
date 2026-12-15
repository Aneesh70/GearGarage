import * as z from "zod"

// Upper limit for one line, so an absurd number is rejected before it reaches the database.
export const CART_QUANTITY_MAX = 99

const quantity = z
  .number({ error: "Quantity must be a whole number" })
  .int("Quantity must be a whole number")
  .min(1, "Quantity must be at least 1")
  .max(CART_QUANTITY_MAX, `Quantity cannot be more than ${CART_QUANTITY_MAX}`)

export const addToCartSchema = z.object({
  productId: z.number({ error: "Choose a product" }).int("Choose a product").positive("Choose a product"),
  quantity: quantity.default(1),
})

export const setQuantitySchema = z.object({ quantity })
