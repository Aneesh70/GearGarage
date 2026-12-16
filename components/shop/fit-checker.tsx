"use client"

import { Check, Sparkles, X } from "lucide-react"
import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FIT_CHECK_FALLBACK } from "@/lib/ai/fit-check"
import { QUESTION_MAX, QUESTION_MIN } from "@/lib/validation/ai"
import { Spinner } from "@/components/shop/skeletons"

type Props = {
  productId: number
  // The saved vehicle the box is pre-filled with, or null for a visitor with no vehicle.
  vehicle: { id: number; label: string } | null
}

type Outcome =
  | { kind: "answer"; answer: "yes" | "no"; reason: string; source: "ai" | "rule" }
  | { kind: "message"; text: string }

export function FitChecker({ productId, vehicle }: Props) {
  const prefill = vehicle ? `Will this fit my ${vehicle.label}?` : ""
  const [question, setQuestion] = useState(prefill)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [error, setError] = useState<string | null>(null)
  const id = useId()
  const errorId = `${id}-error`

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const text = question.trim()
    if (text.length < QUESTION_MIN) return void setError("Type a question")
    setError(null)
    setBusy(true)
    setOutcome(null)
    try {
      const response = await fetch("/api/ai/fit-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The saved vehicle is sent only while the question is still the pre-filled one;
        // an edited question is matched to a vehicle by the server.
        body: JSON.stringify({ productId, question: text, ...(vehicle && text === prefill && { vehicleId: vehicle.id }) }),
      })
      const body = await response.json().catch(() => null)
      if (response.status === 422) {
        setError(body?.error?.message ?? "Please check your question")
      } else if (response.ok && body?.answer) {
        setOutcome({ kind: "answer", answer: body.answer, reason: body.reason, source: body.source })
      } else {
        setOutcome({ kind: "message", text: body?.message ?? FIT_CHECK_FALLBACK })
      }
    } catch {
      setOutcome({ kind: "message", text: FIT_CHECK_FALLBACK })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-lg border border-border bg-surface p-4">
      <h2 id={`${id}-title`} className="mb-3 flex items-center gap-2 text-base">
        <Sparkles className="size-4 text-primary" aria-hidden="true" />
        Ask about fit
      </h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-q`}>Your question</Label>
          <Input
            id={`${id}-q`}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={QUESTION_MAX}
            placeholder="Will this fit a 2022 Swift?"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="h-11"
          />
          {error && (
            <p id={errorId} className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <Button type="submit" disabled={busy} className="h-11 w-full sm:w-fit sm:px-6">
          {busy && <Spinner />}
          {busy ? "Checking..." : "Check fit"}
        </Button>
      </form>

      <div aria-live="polite" className="mt-3 empty:mt-0">
        {busy && <p className="text-sm text-muted-foreground">Checking the fit list...</p>}
        {outcome?.kind === "answer" && (
          <div className="flex flex-col gap-1">
            <p
              className={
                outcome.answer === "yes"
                  ? "inline-flex w-fit items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-sm font-medium text-success"
                  : "inline-flex w-fit items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1 text-sm font-medium text-warning"
              }
            >
              {outcome.answer === "yes" ? <Check className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}
              {outcome.answer === "yes" ? "Yes" : "No"}
            </p>
            <p className="text-sm">{outcome.reason}</p>
            <p className="text-xs text-muted-foreground">
              {outcome.source === "ai" ? "Answered by AI from this product's fit list" : "Confirmed by the fit list"}
            </p>
          </div>
        )}
        {outcome?.kind === "message" && <p className="text-sm text-muted-foreground">{outcome.text}</p>}
      </div>
    </section>
  )
}
