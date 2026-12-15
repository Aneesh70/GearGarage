import * as z from "zod"

import { ORDER_STATUSES } from "@/lib/order-status"
import { CATEGORIES } from "@/lib/validation/catalogue"
import { VEHICLE_TYPES } from "@/lib/validation/garage"

export const VEHICLE_YEAR_MIN = 1980
export const NAME_MAX = 120
export const DESCRIPTION_MIN = 10
export const DESCRIPTION_MAX = 1000
export const ADMIN_LIST_LIMIT = 200

// A picture is either one of our own files (/products/...) or a full https address.
export function isValidImageUrl(value: string): boolean {
  if (value.startsWith("/products/")) return !value.includes("..") && !value.includes("//")
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

export const productSchema = z
  .object({
    name: z.string({ error: "Enter a name" }).trim().min(2, "Name must be 2 to 120 characters").max(NAME_MAX, "Name must be 2 to 120 characters"),
    category: z.enum(CATEGORIES, { error: "Choose a category" }),
    price: z
      .number({ error: "Enter a price" })
      .int("Price must be a whole number of rupees")
      .positive("Price must be greater than 0")
      .max(10_000_000, "Price is too high"),
    stock: z
      .number({ error: "Enter the stock" })
      .int("Stock must be a whole number")
      .min(0, "Stock cannot be negative")
      .max(1_000_000, "Stock is too high"),
    imageUrl: z
      .string({ error: "Enter an image URL" })
      .trim()
      .max(500, "Image URL is too long")
      .refine(isValidImageUrl, "Use a /products/... path or an https:// address"),
    description: z
      .string({ error: "Enter a description" })
      .trim()
      .min(DESCRIPTION_MIN, "Description must be 10 to 1000 characters")
      .max(DESCRIPTION_MAX, "Description must be 10 to 1000 characters"),
    isUniversal: z.boolean({ error: "Choose whether it fits every vehicle" }),
    isActive: z.boolean({ error: "Choose whether it is active" }),
    vehicleIds: z.array(z.number().int().positive()).max(500).default([]),
  })
  .superRefine((product, ctx) => {
    if (!product.isUniversal && product.vehicleIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["vehicleIds"],
        message: "Choose at least one vehicle, or mark the product as universal",
      })
    }
  })

export type ProductInput = z.infer<typeof productSchema>

// PATCH /api/admin/products/[id] with only this key is the Hide / Show button.
export const activeSchema = z.strictObject({ isActive: z.boolean() })

export const vehicleSchema = z.object({
  type: z.enum(VEHICLE_TYPES, { error: "Choose car or bike" }),
  brand: z.string({ error: "Enter a brand" }).trim().min(1, "Enter a brand").max(60, "Brand is too long"),
  model: z.string({ error: "Enter a model" }).trim().min(1, "Enter a model").max(60, "Model is too long"),
  year: z
    .number({ error: "Enter a year" })
    .int("Enter a year")
    .min(VEHICLE_YEAR_MIN, `Year must be ${VEHICLE_YEAR_MIN} or later`)
    .max(new Date().getFullYear() + 1, "Year is too far ahead"),
})

export const statusBodySchema = z.object({ status: z.enum(ORDER_STATUSES, { error: "Status must be placed, shipped or delivered" }) })

export const adminOrdersQuerySchema = z.object({
  status: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.enum(ORDER_STATUSES).optional()),
})

export const adminProductsQuerySchema = z.object({
  q: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().trim().min(1).max(80).optional()),
})
