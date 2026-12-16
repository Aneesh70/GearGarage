"use client"

import { AlertTriangle, Minus, Plus } from "lucide-react"
import Image from "next/image"
import { isExternalImage } from "@/lib/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import type { CartLine as CartLineData } from "@/lib/cart"
import { formatRupees } from "@/lib/format"
import { isOverStock } from "@/lib/stock"
import { CATEGORY_LABELS } from "@/lib/validation/catalogue"

type CartLineProps = {
  line: CartLineData
  vehicleLabel: string | null
}

export function CartLine({ line, vehicleLabel }: CartLineProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const category = CATEGORY_LABELS[line.category]
  // A stock drop after the line was added can leave the quantity above what is available.
  const shown = Math.min(line.quantity, line.stock)

  async function call(method: "PATCH" | "DELETE", body: unknown, success: string) {
    setBusy(true)
    try {
      const response = await fetch(`/api/cart/${line.productId}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.error?.message ?? "Something went wrong. Please try again.")
        return
      }
      if (data?.capped) toast.info(`Only ${line.stock} available. Quantity set to ${data.quantity}.`)
      else if (success) toast.success(success)
      router.refresh()
    } catch {
      toast.error("Could not reach the server. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="flex gap-4 rounded-lg border border-border bg-surface p-3 sm:p-4">
      <Link href={`/products/${line.productId}`} className="relative block h-24 w-28 shrink-0 overflow-hidden rounded-md bg-surface-raised">
        <Image src={line.imageUrl} unoptimized={isExternalImage(line.imageUrl)} alt={`${line.name} (${category})`} fill sizes="112px" className="object-cover" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/products/${line.productId}`} className="flex min-h-11 items-center font-medium hover:underline">
              <span className="line-clamp-2">{line.name}</span>
            </Link>
            <p className="text-xs text-muted-foreground">{category}</p>
          </div>
          <p className="tabular shrink-0 font-semibold">{formatRupees(line.price)}</p>
        </div>

        {!line.available && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            {line.soldOut ? "Out of stock. Remove it to continue." : "No longer available. Remove it to continue."}
          </p>
        )}
        {isOverStock(line) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-warning">
            <p className="flex items-center gap-1.5">
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              You asked for {line.quantity}, but only {line.stock} {line.stock === 1 ? "is" : "are"} left.
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-11 text-foreground"
              disabled={busy}
              aria-label={`Set quantity of ${line.name} to ${line.stock}`}
              onClick={() => call("PATCH", { quantity: line.stock }, "Quantity updated")}
            >
              Set to {line.stock}
            </Button>
          </div>
        )}
        {line.available && line.fit === "no-fit" && vehicleLabel && (
          <p className="flex items-center gap-1.5 text-sm text-warning">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            Does not fit your {vehicleLabel}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1">
          {line.available && (
            <div role="group" aria-label={`Quantity of ${line.name}`} className="flex items-center">
              <Button
                type="button"
                variant="outline"
                className="size-11"
                aria-label={`Decrease quantity of ${line.name}`}
                disabled={busy || shown <= 1}
                onClick={() => call("PATCH", { quantity: shown - 1 }, "")}
              >
                <Minus className="size-4" aria-hidden="true" />
              </Button>
              <output aria-live="polite" className="tabular w-10 text-center font-medium">
                {shown}
              </output>
              <Button
                type="button"
                variant="outline"
                className="size-11"
                aria-label={`Increase quantity of ${line.name}`}
                disabled={busy || shown >= line.stock}
                onClick={() => call("PATCH", { quantity: shown + 1 }, "")}
              >
                <Plus className="size-4" aria-hidden="true" />
              </Button>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            aria-label={`Remove ${line.name} from cart`}
            disabled={busy}
            onClick={() => call("DELETE", {}, "Removed from cart")}
          >
            Remove
          </Button>
          {line.available && !isOverStock(line) && shown >= line.stock && (
            <p className="text-sm text-muted-foreground">Only {line.stock} available</p>
          )}
        </div>
      </div>
    </li>
  )
}
