import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const db = vi.hoisted(() => ({
  review: { count: vi.fn(), findMany: vi.fn(), create: vi.fn() },
  product: { findUnique: vi.fn(), findFirst: vi.fn() },
  reviewSummary: { upsert: vi.fn() },
  orderItem: { findFirst: vi.fn() },
}))
vi.mock("@/lib/db", () => ({ db }))

const askJson = vi.hoisted(() => vi.fn())
vi.mock("@/lib/ai/provider", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/ai/provider")>()), askJson }))

import { AiError } from "@/lib/ai/provider"
import { createReview, refreshReviewSummary } from "@/lib/reviews"

const summary = { summary: "Buyers like it.", tags: ["Good grip", "Solid", "Fair price"] }

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
  db.product.findUnique.mockResolvedValue({ name: "Handlebar Mount" })
  db.review.findMany.mockResolvedValue([{ rating: 5, text: "Holds my phone well." }])
})

describe("refreshReviewSummary", () => {
  it("does nothing below 3 reviews and never calls the AI", async () => {
    db.review.count.mockResolvedValue(2)
    await refreshReviewSummary(28)
    expect(askJson).not.toHaveBeenCalled()
    expect(db.reviewSummary.upsert).not.toHaveBeenCalled()
  })
  it("the third review creates the summary, the fourth updates it with the new count", async () => {
    askJson.mockResolvedValue(summary)
    db.review.count.mockResolvedValueOnce(3)
    await refreshReviewSummary(28)
    expect(db.reviewSummary.upsert).toHaveBeenLastCalledWith(expect.objectContaining({ create: expect.objectContaining({ reviewCountAtGeneration: 3 }), update: expect.objectContaining({ reviewCountAtGeneration: 3 }) }))
    db.review.count.mockResolvedValueOnce(4)
    await refreshReviewSummary(28)
    expect(db.reviewSummary.upsert).toHaveBeenLastCalledWith(expect.objectContaining({ update: expect.objectContaining({ reviewCountAtGeneration: 4, tags: summary.tags }) }))
    expect(askJson).toHaveBeenCalledTimes(2)
  })
  it("keeps the old summary and does not throw when the AI fails or replies badly", async () => {
    db.review.count.mockResolvedValue(4)
    askJson.mockRejectedValueOnce(new AiError("timeout"))
    await expect(refreshReviewSummary(28)).resolves.toBeUndefined()
    askJson.mockResolvedValueOnce({ summary: "ok", tags: ["only one"] })
    await expect(refreshReviewSummary(28)).resolves.toBeUndefined()
    expect(db.reviewSummary.upsert).not.toHaveBeenCalled()
  })
  it("does not log review text or the reply when it fails", async () => {
    db.review.count.mockResolvedValue(4)
    askJson.mockRejectedValueOnce(new AiError("http"))
    await refreshReviewSummary(28)
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("Holds my phone well.")
  })
})

describe("createReview", () => {
  it("blocks a non-buyer with 403 and saves nothing (T-12)", async () => {
    db.product.findFirst.mockResolvedValue({ id: 28 })
    db.orderItem.findFirst.mockResolvedValue(null)
    await expect(createReview(2, 28, 5, "Lovely product here")).rejects.toMatchObject({ code: "FORBIDDEN" })
    expect(db.review.create).not.toHaveBeenCalled()
  })
  it("answers 404 for a missing or hidden product, before checking purchases", async () => {
    db.product.findFirst.mockResolvedValue(null)
    await expect(createReview(2, 99, 5, "Lovely product here")).rejects.toMatchObject({ code: "NOT_FOUND" })
    expect(db.orderItem.findFirst).not.toHaveBeenCalled()
  })
  it("turns a unique-key clash into 409", async () => {
    db.product.findFirst.mockResolvedValue({ id: 28 })
    db.orderItem.findFirst.mockResolvedValue({ id: 1 })
    db.review.create.mockRejectedValue(Object.assign(new Error("dup"), { code: "P2002" }))
    await expect(createReview(2, 28, 5, "Lovely product here")).rejects.toMatchObject({ code: "CONFLICT" })
  })
  it("saves a buyer's review", async () => {
    db.product.findFirst.mockResolvedValue({ id: 28 })
    db.orderItem.findFirst.mockResolvedValue({ id: 1 })
    db.review.create.mockResolvedValue({ id: 13, rating: 5, text: "Lovely product here", createdAt: new Date() })
    await expect(createReview(2, 28, 5, "Lovely product here")).resolves.toMatchObject({ id: 13 })
    expect(db.review.create).toHaveBeenCalledWith(expect.objectContaining({ data: { productId: 28, userId: 2, rating: 5, text: "Lovely product here" } }))
  })
})
