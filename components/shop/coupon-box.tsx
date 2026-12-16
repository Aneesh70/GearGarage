"use client"

import { useId, useState, type FormEvent } from "react"

import { useInstallation } from "@/components/shop/installation-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatRupees } from "@/lib/format"
import { Spinner } from "@/components/shop/skeletons"

// "Coupon [ ][Apply]" in the order summary. The preview is for display; checkout judges the code again.
export function CouponBox({ subtotal }: { subtotal: number }) {
  const { coupon, setCoupon } = useInstallation()
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const id = useId()
  const applied = coupon?.subtotal === subtotal ? coupon : null

  async function apply(event: FormEvent) {
    event.preventDefault()
    if (!code.trim()) return setError("Enter a coupon code")
    setBusy(true)
    setError(null)
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        setCoupon(null)
        setError(body?.error?.message ?? "Could not check that code. Please try again.")
        return
      }
      setCoupon(body)
      setCode("")
    } catch {
      setError("Could not reach the server. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      {applied ? (
        <div className="flex items-center justify-between gap-3">
          <p>
            <strong>{applied.code}</strong> saves {formatRupees(applied.discount)}
          </p>
          <Button type="button" variant="ghost" className="h-11 px-3" onClick={() => setCoupon(null)}>
            Remove<span className="sr-only"> coupon {applied.code}</span>
          </Button>
        </div>
      ) : (
        <form onSubmit={apply} noValidate className="flex flex-col gap-1.5">
          <Label htmlFor={id}>Coupon code</Label>
          <div className="flex gap-2">
            <Input
              id={id}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className="h-11 min-w-0 uppercase"
            />
            <Button type="submit" variant="outline" className="h-11 px-4" disabled={busy}>
              {busy && <Spinner />}
              {busy ? "Checking..." : "Apply"}
            </Button>
          </div>
        </form>
      )}
      <p id={`${id}-error`} role="status" className="text-sm text-destructive">
        {applied ? "" : error}
      </p>
    </div>
  )
}
