import "server-only"

import { buildSummaryRequest, parseSummary, SUMMARY_MIN_REVIEWS, SUMMARY_SOURCE_LIMIT } from "@/lib/ai/review-summary"
import { AiError, askJson } from "@/lib/ai/provider"
import { ApiError } from "@/lib/api/errors"
import { db } from "@/lib/db"

export const REVIEWS_SHOWN = 10

export type ReviewViewer = "anonymous" | "not-buyer" | "already-reviewed" | "can-review"

export type ReviewData = {
  count: number
  // Average of all ratings, one decimal, or null when there are none.
  average: number | null
  summary: { text: string; tags: string[] } | null
  reviews: { id: number; rating: number; text: string; authorName: string; createdAt: Date }[]
  viewer: ReviewViewer
}

// Reviews are shown by first name only; no email or surname leaves the server.
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "Customer"

// True when the user has the product in one of their own orders, in any status.
export async function hasBought(userId: number, productId: number): Promise<boolean> {
  const row = await db.orderItem.findFirst({ where: { productId, order: { userId } }, select: { id: true } })
  return row !== null
}

// Everything the product page shows about reviews. Reads: reviews, review_summaries, users (name only),
// order_items and orders (to decide whether this viewer may write a review).
export async function getReviewData(productId: number, userId: number | null): Promise<ReviewData> {
  const [stats, rows, summary] = await Promise.all([
    db.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: { _all: true } }),
    db.review.findMany({
      where: { productId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: REVIEWS_SHOWN,
      select: { id: true, rating: true, text: true, createdAt: true, user: { select: { name: true } } },
    }),
    db.reviewSummary.findUnique({ where: { productId }, select: { summary: true, tags: true } }),
  ])

  let viewer: ReviewViewer = "anonymous"
  if (userId !== null) {
    const mine = await db.review.findUnique({ where: { productId_userId: { productId, userId } }, select: { id: true } })
    viewer = mine ? "already-reviewed" : (await hasBought(userId, productId)) ? "can-review" : "not-buyer"
  }

  return {
    count: stats._count._all,
    average: stats._avg.rating === null ? null : Math.round(stats._avg.rating * 10) / 10,
    summary: summary ? { text: summary.summary, tags: summary.tags } : null,
    reviews: rows.map((r) => ({ id: r.id, rating: r.rating, text: r.text, authorName: firstName(r.user.name), createdAt: r.createdAt })),
    viewer,
  }
}

// Saves one review. The product must be active, the user must have bought it, and each user may
// review a product once. Writes: reviews. The review is committed before any AI call.
export async function createReview(userId: number, productId: number, rating: number, text: string) {
  const product = await db.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true } })
  if (!product) throw new ApiError("NOT_FOUND", "Product not found")
  if (!(await hasBought(userId, productId))) throw new ApiError("FORBIDDEN", "Only customers who bought this can review it")
  try {
    return await db.review.create({ data: { productId, userId, rating, text }, select: { id: true, rating: true, text: true, createdAt: true } })
  } catch (error) {
    // The unique key (product, user) is the real guard against a double submit.
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError("CONFLICT", "You have already reviewed this product")
    }
    throw error
  }
}

// Rewrites the cached summary from the latest reviews once the product has enough of them.
// Never throws: on any AI failure the older summary stays and the next review tries again.
// Writes: review_summaries.
export async function refreshReviewSummary(productId: number): Promise<void> {
  try {
    const count = await db.review.count({ where: { productId } })
    if (count < SUMMARY_MIN_REVIEWS) return
    const [product, recent] = await Promise.all([
      db.product.findUnique({ where: { id: productId }, select: { name: true } }),
      db.review.findMany({
        where: { productId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: SUMMARY_SOURCE_LIMIT,
        select: { rating: true, text: true },
      }),
    ])
    if (!product) return
    const result = parseSummary(await askJson(buildSummaryRequest(product.name, recent)))
    if (!result) {
      console.error("AI review summary failed: reply did not match the expected shape")
      return
    }
    await db.reviewSummary.upsert({
      where: { productId },
      create: { productId, summary: result.summary, tags: result.tags, reviewCountAtGeneration: count },
      update: { summary: result.summary, tags: result.tags, reviewCountAtGeneration: count },
    })
  } catch (error) {
    // Only the kind of failure is logged, never the reviews or the reply.
    console.error("AI review summary failed:", error instanceof AiError ? error.kind : "unexpected")
  }
}
