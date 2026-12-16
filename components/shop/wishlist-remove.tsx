"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

export function WishlistRemove({ productId, name }: { productId: number; name: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function remove() {
    setBusy(true)
    try {
      const response = await fetch(`/api/wishlist/${productId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        toast.error(body?.error?.message ?? "Could not remove it. Please try again.")
        setBusy(false)
        return
      }
      toast.success("Removed from your wishlist")
      router.refresh()
    } catch {
      toast.error("Could not reach the server. Check your connection and try again.")
      setBusy(false)
    }
  }

  return (
    <Button type="button" variant="ghost" className="m-2 h-11" disabled={busy} onClick={remove}>
      Remove<span className="sr-only"> {name} from your wishlist</span>
    </Button>
  )
}
