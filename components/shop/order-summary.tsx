import { AlertTriangle } from "lucide-react"
import Image from "next/image"
import { isExternalImage } from "@/lib/image"

import type { Cart } from "@/lib/cart"
import { CouponBox } from "@/components/shop/coupon-box"
import { SummaryTotals } from "@/components/shop/installation-context"
import { misfitLines } from "@/lib/fit-warnings"
import { formatRupees } from "@/lib/format"

// The server-computed summary; it is shown twice (sidebar and a mobile accordion).
export function OrderSummary({ cart, vehicleLabel }: { cart: Cart; vehicleLabel: string | null }) {
  const misfits = new Set(misfitLines(cart.lines).map((line) => line.productId))

  return (
    <div className="flex flex-col gap-3 text-sm">
      <ul className="flex flex-col gap-2">
        {cart.lines.map((line) => (
          <li key={line.productId} className="flex items-center gap-3">
            <span className="relative size-10 shrink-0 overflow-hidden rounded bg-surface-raised">
              <Image src={line.imageUrl} unoptimized={isExternalImage(line.imageUrl)} alt="" fill sizes="40px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              {/* The quantity stays outside the truncated part, so a long name cannot hide it. */}
              <span className="flex gap-1">
                <span className="truncate">{line.name}</span>
                <span className="shrink-0 text-muted-foreground">x{line.quantity}</span>
              </span>
              {misfits.has(line.productId) && vehicleLabel && (
                <span className="flex items-start gap-1 text-xs text-warning">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Does not fit your {vehicleLabel}
                </span>
              )}
            </span>
            <span className="tabular shrink-0">{formatRupees(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <CouponBox subtotal={cart.subtotal} />
      <SummaryTotals subtotal={cart.subtotal} discount={cart.bundleSaving} />
    </div>
  )
}
