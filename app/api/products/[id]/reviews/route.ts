import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { REVIEW_LIMIT, rateLimit } from "@/lib/rate-limit"
import { createReview, getReviewData, refreshReviewSummary } from "@/lib/reviews"
import { positiveIdSchema } from "@/lib/validation/garage"
import { reviewSchema } from "@/lib/validation/reviews"

// A buyer rates and reviews a product (T-12: non-buyers get 403, a second review 409). The review is
// saved first; the AI summary is refreshed afterwards and a failure there never loses the review.
// Writes: reviews, review_summaries. Reads: order_items, orders, products.
export const POST = handle(async (request: Request, context: RouteContext<"/api/products/[id]/reviews">) => {
  assertSameOrigin(request)
  const user = await requireUserApi()
  rateLimit(request, "review", REVIEW_LIMIT)

  const id = positiveIdSchema.safeParse((await context.params).id)
  if (!id.success) throw new ApiError("NOT_FOUND", "Product not found")
  const parsed = reviewSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  const review = await createReview(user.id, id.data, parsed.data.rating, parsed.data.text)
  await refreshReviewSummary(id.data)
  const { summary, count, average } = await getReviewData(id.data, user.id)
  return NextResponse.json({ review, summary, count, average }, { status: 201 })
})
