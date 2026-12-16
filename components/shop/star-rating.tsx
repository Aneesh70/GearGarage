import { Star } from "lucide-react"

import { RATING_MAX } from "@/lib/validation/reviews"

type Props = {
  // Average or single rating, 0 to 5.
  value: number
  // Shown next to the stars, for example "4.5 (12 reviews)".
  label?: string
}

// Read-only stars. The meaning is also in text (screen readers and the visible label), never only
// in the colour or the fill of the stars.
export function StarRating({ value, label }: Props) {
  const filled = Math.round(value)
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-flex" aria-hidden="true">
        {Array.from({ length: RATING_MAX }, (_, i) => (
          <Star key={i} className={i < filled ? "size-4 fill-primary text-primary" : "size-4 text-muted-foreground"} />
        ))}
      </span>
      <span className="sr-only">{`Rated ${value} out of ${RATING_MAX}`}</span>
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
    </span>
  )
}
