"use client"

import { Bell, Check } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Spinner } from "@/components/shop/skeletons"
import { Button } from "@/components/ui/button"

type NotifyMeProps = { productId: number; isLoggedIn: boolean; alreadyRequested: boolean }

// Shown only for a sold-out part. A visitor is sent to log in and brought back here.
export function NotifyMe({ productId, isLoggedIn, alreadyRequested }: NotifyMeProps) {
  const router = useRouter()
  const [saved, setSaved] = useState(alreadyRequested)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const goToLogin = () => router.push(`/login?next=${encodeURIComponent(`/products/${productId}`)}`)

  async function ask() {
    if (!isLoggedIn) return goToLogin()
    setBusy(true)
    setError(null)
    try {
      // The server requires a JSON content type on every write (CSRF defence).
      const response = await fetch(`/api/notify/${productId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
      if (response.status === 401) return goToLogin()
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        setError(body?.error?.message ?? "Could not save your request. Please try again.")
        // The part may be back in stock: show the current state.
        if (response.status === 409 || response.status === 404) router.refresh()
        return
      }
      setSaved(true)
    } catch {
      setError("Could not reach the server. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button type="button" variant="outline" className="h-11 px-4 text-sm" disabled={busy || saved} onClick={ask}>
        {saved ? <Check aria-hidden="true" /> : busy ? <Spinner /> : <Bell aria-hidden="true" />}
        {saved ? "Request saved" : busy ? "Saving..." : "Notify me"}
      </Button>
      <p role="status" aria-live="polite" className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {error ?? (saved ? "We saved your request. This demo store does not send emails, so please check back." : "")}
      </p>
    </div>
  )
}
