import * as z from "zod"

export const REVIEW_TEXT_MIN = 10
export const REVIEW_TEXT_MAX = 500
export const RATING_MIN = 1
export const RATING_MAX = 5

// Body of POST /api/products/[id]/reviews.
export const reviewSchema = z.object({
  rating: z
    .number({ error: "Choose a rating from 1 to 5" })
    .int("Choose a rating from 1 to 5")
    .min(RATING_MIN, "Choose a rating from 1 to 5")
    .max(RATING_MAX, "Choose a rating from 1 to 5"),
  text: z
    .string({ error: "Write a short review" })
    .trim()
    .min(REVIEW_TEXT_MIN, `Write at least ${REVIEW_TEXT_MIN} characters`)
    .max(REVIEW_TEXT_MAX, `Keep the review under ${REVIEW_TEXT_MAX} characters`),
})
