"use client"

import { ShoppingCart } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/shop/skeletons"

type Props = { bundleId: number; name: string; isLoggedIn: boolean; available: boolean }

// "Add bundle to cart". A visitor is sent to log in and brought back to /bundles. The server adds
// every item (capped at stock) and says when it had to cap one.
export function AddBundleButton({ bundleId, name, isLoggedIn, available }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function add() {
    if (!isLoggedIn) return router.push(`/login?next=${encodeURIComponent("/bundles")}`)
    setBusy(true)
    try {
      const response = await fetch("/api/cart/bundles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bundleId }),
      })
      if (response.status === 401) return router.push(`/login?next=${encodeURIComponent("/bundles")}`)
      const data = await response.json().catch(() => null)
      if (!response.ok) return void toast.error(data?.error?.message ?? "Something went wrong. Please try again.")
      if (data?.capped) toast.info(`${name} added. Some items were limited to the stock we have.`)
      else toast.success(`${name} added to your cart`)
      router.refresh()
    } catch {
      toast.error("Could not reach the server. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button onClick={add} disabled={busy || !available} className="h-11 w-full sm:w-fit sm:px-6">
      <ShoppingCart className="size-4" aria-hidden="true" />
      {busy && <Spinner />}
      {busy ? "Adding..." : "Add bundle to cart"}
    </Button>
  )
}
