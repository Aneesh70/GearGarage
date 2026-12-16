import { Sparkles } from "lucide-react"
import Link from "next/link"

import { ReviewForm } from "@/components/shop/review-form"
import { StarRating } from "@/components/shop/star-rating"
import { SUMMARY_MIN_REVIEWS } from "@/lib/ai/review-summary"
import { formatDate } from "@/lib/format"
import type { ReviewData } from "@/lib/reviews"

type Props = { productId: number; productName: string; data: ReviewData }

// Reviews block of the product page: the AI summary (only when there is a stored one, so a page view
// never calls the AI), the latest reviews and the right call to action for this viewer.
export function ReviewsSection({ productId, productName, data }: Props) {
  const { count, summary, reviews, viewer } = data

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-10 scroll-mt-20">
      {summary && count >= SUMMARY_MIN_REVIEWS && (
        <div className="mb-8 rounded-lg border border-border bg-surface p-4">
          <h2 className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            Customers say
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">AI-generated from customer reviews</p>
          <p className="mt-3 max-w-3xl">{summary.text}</p>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Review themes">
            {summary.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-border bg-surface-raised px-3 py-1 text-sm">
                {tag}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews-heading">{`Reviews (${count})`}</h2>
        {viewer === "can-review" && <ReviewForm productId={productId} productName={productName} />}
      </div>

      {viewer === "anonymous" && (
        <p className="mb-4 text-sm text-muted-foreground">
          <Link href={`/login?next=${encodeURIComponent(`/products/${productId}`)}`} className="inline-flex min-h-11 min-w-11 items-center underline">
            Log in
          </Link>{" "}
          to review a part you bought.
        </p>
      )}
      {viewer === "not-buyer" && <p className="mb-4 text-sm text-muted-foreground">Only customers who bought this can review it.</p>}
      {viewer === "already-reviewed" && <p className="mb-4 text-sm text-muted-foreground">You have already reviewed this product. Thank you.</p>}

      {count === 0 && <p className="text-muted-foreground">Be the first to review.</p>}
      {count > 0 && count < SUMMARY_MIN_REVIEWS && (
        <p className="mb-4 text-sm text-muted-foreground">The customer summary appears here after three ratings.</p>
      )}

      <ul className="flex flex-col gap-4">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-lg border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StarRating value={review.rating} label={`${review.rating} of 5`} />
              <p className="text-sm text-muted-foreground">
                {review.authorName} · {formatDate(review.createdAt)}
              </p>
            </div>
            <p className="mt-2 whitespace-pre-line break-words">{review.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
