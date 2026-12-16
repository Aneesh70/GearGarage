import * as z from "zod"

export const QUESTION_MIN = 3
export const QUESTION_MAX = 200

const id = z.number({ error: "Invalid id" }).int("Invalid id").positive("Invalid id")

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
