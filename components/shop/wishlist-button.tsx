"use client"

import { Heart } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Props = { productId: number; isLoggedIn: boolean; initiallySaved: boolean }

// Add to or remove from the wishlist on the product page. A visitor is sent to log in and back.
export function WishlistButton({ productId, isLoggedIn, initiallySaved }: Props) {
  const router = useRouter()
  const [saved, setSaved] = useState(initiallySaved)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  const goToLogin = () => router.push(`/login?next=${encodeURIComponent(`/products/${productId}`)}`)

  async function toggle() {
    if (!isLoggedIn) return goToLogin()
    setBusy(true)
    setMessage("")
    try {
      const response = await fetch(`/api/wishlist/${productId}`, {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
      if (response.status === 401) return goToLogin()
      const body = await response.json().catch(() => null)
      if (!response.ok) return setMessage(body?.error?.message ?? "Could not update your wishlist. Please try again.")
      setSaved(body.saved)
      setMessage(body.saved ? "Added to your wishlist." : "Removed from your wishlist.")
    } catch {
      setMessage("Could not reach the server. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button type="button" variant="outline" className="h-11 px-4 text-sm" disabled={busy} onClick={toggle}>
        <Heart aria-hidden="true" className={cn(saved && "fill-current text-primary")} />
        {saved ? "Remove from wishlist" : "Add to wishlist"}
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  )
}
