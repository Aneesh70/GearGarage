"use client"

import { Star } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RATING_MAX, REVIEW_TEXT_MAX, REVIEW_TEXT_MIN, reviewSchema } from "@/lib/validation/reviews"
import { Spinner } from "@/components/shop/skeletons"

type Props = { productId: number; productName: string }

type Errors = { rating?: string; text?: string; form?: string }

// "Write a review" button and dialog for a logged-in buyer. The server decides who may review;
// this form only gives early feedback with the same rules.
export function ReviewForm({ productId, productName }: Props) {
  const router = useRouter()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState("")
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = reviewSchema.safeParse({ rating: rating || undefined, text })
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) next[issue.path[0] === "rating" ? "rating" : "text"] ??= issue.message
      return setErrors(next)
    }
    setErrors({})
    setBusy(true)
    try {
      const response = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      })
      if (response.status === 201) {
        toast.success("Thanks, your review is posted")
        setOpen(false)
        setRating(0)
        setText("")
        router.refresh()
        return
      }
      const body = await response.json().catch(() => null)
      const fields = body?.error?.fields as Record<string, string> | undefined
      setErrors({ rating: fields?.rating, text: fields?.text, form: fields ? undefined : (body?.error?.message ?? "Something went wrong. Please try again.") })
      // A 409 or 403 means the page is out of date; refresh so the right message shows.
      if (response.status === 409 || response.status === 403) router.refresh()
    } catch {
      setErrors({ form: "We could not reach the server. Please try again." })
    } finally {
      setBusy(false)
    }
  }

  const ratingError = `${id}-rating-error`
  const textError = `${id}-text-error`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="h-11 px-6" />}>Write a review</DialogTrigger>
      <DialogContent>
        <DialogTitle>Write a review</DialogTitle>
        <DialogDescription>{productName}</DialogDescription>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <fieldset aria-describedby={errors.rating ? ratingError : undefined} className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Rating *</legend>
            <div className="flex flex-wrap items-center gap-1">
              {Array.from({ length: RATING_MAX }, (_, i) => i + 1).map((value) => (
                <label key={value} className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                  <input
                    type="radio"
                    name={`${id}-rating`}
                    value={value}
                    checked={rating === value}
                    onChange={() => {
                      setRating(value)
                      setErrors((current) => ({ ...current, rating: undefined }))
                    }}
                    className="peer sr-only"
                  />
                  <Star className={value <= rating ? "size-7 fill-primary text-primary" : "size-7 text-muted-foreground"} aria-hidden="true" />
                  <span className="sr-only">{`${value} ${value === 1 ? "star" : "stars"}`}</span>
                </label>
              ))}
              <span className="ml-2 text-sm text-muted-foreground">{rating ? `${rating} of ${RATING_MAX}` : "Choose a rating"}</span>
            </div>
            {errors.rating && (
              <p id={ratingError} className="text-sm text-destructive">
                {errors.rating}
              </p>
            )}
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-text`}>Review *</Label>
            <Textarea
              id={`${id}-text`}
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                setErrors((current) => ({ ...current, text: undefined }))
              }}
              maxLength={REVIEW_TEXT_MAX}
              placeholder={`What did you like or dislike? (at least ${REVIEW_TEXT_MIN} characters)`}
              aria-invalid={errors.text ? true : undefined}
              aria-describedby={errors.text ? textError : undefined}
            />
            <div className="flex justify-between gap-2 text-sm">
              <p id={textError} className="text-destructive">
                {errors.text}
              </p>
              <p className="tabular text-muted-foreground">{`${text.length}/${REVIEW_TEXT_MAX}`}</p>
            </div>
          </div>

          <p aria-live="polite" className="text-sm text-destructive empty:hidden">
            {errors.form}
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-11 px-6" disabled={busy}>
              {busy && <Spinner />}
              {busy ? "Posting..." : "Submit"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
