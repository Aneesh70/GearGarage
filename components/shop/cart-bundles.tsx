"use client"

import { Package } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import type { CartBundleInfo } from "@/lib/cart"
import { formatRupees } from "@/lib/format"

// The bundles in the cart with the saving each one still earns. A bundle whose items are no longer
// all in the cart says so (the saving only counts complete sets).
export function CartBundles({ bundles }: { bundles: CartBundleInfo[] }) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<number | null>(null)

  async function remove(bundle: CartBundleInfo) {
    setBusyId(bundle.id)
    try {
      const response = await fetch(`/api/cart/bundles/${bundle.id}`, {
        method: "DELETE",
        // The server requires a JSON content type on every write (CSRF defence).
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        return void toast.error(data?.error?.message ?? "Something went wrong. Please try again.")
      }
      toast.success(`${bundle.name} removed from your cart`)
      router.refresh()
    } catch {
      toast.error("Could not reach the server. Check your connection and try again.")
    } finally {
      setBusyId(null)
    }
  }

  if (bundles.length === 0) return null
  return (
    <section aria-labelledby="cart-bundles-heading" className="mb-4 rounded-lg border border-border bg-surface p-3 sm:p-4">
      <h2 id="cart-bundles-heading" className="mb-2 flex items-center gap-2 text-base">
        <Package className="size-4 text-primary" aria-hidden="true" />
        Bundles in your cart
      </h2>
      <ul className="flex flex-col gap-2">
        {bundles.map((bundle) => (
          <li key={bundle.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div>
              <p className="font-medium">
                {bundle.name}
                {bundle.quantity > 1 && <span className="text-muted-foreground"> x{bundle.quantity}</span>}
              </p>
              {bundle.saving > 0 ? (
                <p className="tabular text-success">
                  You save {formatRupees(bundle.saving)}
                  {!bundle.complete && " (some sets are incomplete)"}
                </p>
              ) : (
                <p className="text-warning">Incomplete: add the missing items back to get the bundle price.</p>
              )}
            </div>
            <Button variant="outline" className="h-11" disabled={busyId === bundle.id} onClick={() => remove(bundle)} aria-label={`Remove bundle ${bundle.name}`}>
              Remove bundle
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
