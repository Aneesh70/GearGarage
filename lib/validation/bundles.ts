import * as z from "zod"

import { NAME_MAX } from "@/lib/validation/admin"

export const BUNDLE_ITEMS_MIN = 2
export const BUNDLE_ITEMS_MAX = 6
export const BUNDLE_ITEM_QUANTITY_MAX = 5
// How many sets of one bundle a cart may hold.
export const BUNDLE_CART_MAX = 10
const PRICE_MAX = 10_000_000

const id = (message: string) => z.number({ error: message }).int(message).positive(message)

// Body of POST /api/admin/bundles and the full edit of PATCH /api/admin/bundles/[id]. The browser
// never sends the item total or the saving: the server computes them from the current prices.
export const bundleSchema = z
  .object({
    name: z.string({ error: "Enter a name" }).trim().min(2, "Name must be 2 to 120 characters").max(NAME_MAX, "Name must be 2 to 120 characters"),
    price: z
      .number({ error: "Enter a bundle price" })
      .int("Price must be a whole number of rupees")
      .positive("Price must be greater than 0")
      .max(PRICE_MAX, "Price is too high"),
    isActive: z.boolean({ error: "Choose whether it is active" }).default(true),
    items: z
      .array(
        z.object({
          productId: id("Choose a product"),
          quantity: z
            .number({ error: "Quantity must be a whole number" })
            .int("Quantity must be a whole number")
            .min(1, "Quantity must be at least 1")
            .max(BUNDLE_ITEM_QUANTITY_MAX, `Quantity cannot be more than ${BUNDLE_ITEM_QUANTITY_MAX}`),
        }),
        { error: "Add the items" },
      )
      .min(BUNDLE_ITEMS_MIN, `A bundle needs at least ${BUNDLE_ITEMS_MIN} items`)
      .max(BUNDLE_ITEMS_MAX, `A bundle can have at most ${BUNDLE_ITEMS_MAX} items`),
  })
  .superRefine((bundle, context) => {
    const ids = bundle.items.map((item) => item.productId)
    if (new Set(ids).size !== ids.length) {
      context.addIssue({ code: "custom", path: ["items"], message: "Each product can be in a bundle only once" })
    }
  })

export type BundleInput = z.infer<typeof bundleSchema>

// POST /api/cart/bundles
export const cartBundleSchema = z.object({ bundleId: id("Choose a bundle") })
