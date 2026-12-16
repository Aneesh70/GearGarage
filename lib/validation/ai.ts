import * as z from "zod"

import { NAME_MAX } from "@/lib/validation/admin"
import { CATEGORIES } from "@/lib/validation/catalogue"

export const QUESTION_MIN = 3
export const QUESTION_MAX = 200

const id = z.number({ error: "Invalid id" }).int("Invalid id").positive("Invalid id")

// Body of POST /api/admin/ai/describe: the same name and category rules as the product form.
export const describeSchema = z.object({
  name: z.string({ error: "Enter a name" }).trim().min(2, "Enter a name first.").max(NAME_MAX, "Name must be 2 to 120 characters"),
  category: z.enum(CATEGORIES, { error: "Choose a category" }),
})

// Body of POST /api/ai/fit-check. vehicleId is the saved vehicle the box was pre-filled with.
export const fitCheckSchema = z.object({
  productId: id,
  question: z
    .string({ error: "Type a question" })
    .trim()
    .min(QUESTION_MIN, "Type a question")
    .max(QUESTION_MAX, `Keep the question under ${QUESTION_MAX} characters`),
  vehicleId: id.optional(),
})
