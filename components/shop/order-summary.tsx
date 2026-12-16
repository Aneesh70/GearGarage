import Image from "next/image"
import { isExternalImage } from "@/lib/image"

import type { Cart } from "@/lib/cart"
import { SummaryTotals } from "@/components/shop/installation-context"
import { formatRupees } from "@/lib/format"

// The server-computed summary; it is shown twice (sidebar and a mobile accordion).
export function OrderSummary({ cart }: { cart: Cart }) {
  const misfits = cart.lines.filter((line) => line.available && line.fit === "no-fit").length

  return (
    <div className="flex flex-col gap-3 text-sm">
      <ul className="flex flex-col gap-2">
        {cart.lines.map((line) => (
          <li key={line.productId} className="flex items-center gap-3">
            <span className="relative size-10 shrink-0 overflow-hidden rounded bg-surface-raised">
              <Image src={line.imageUrl} unoptimized={isExternalImage(line.imageUrl)} alt="" fill sizes="40px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1 truncate">
              {line.name} <span className="text-muted-foreground">x{line.quantity}</span>
            </span>
            <span className="tabular shrink-0">{formatRupees(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>
      {misfits > 0 && (
        <p className="text-warning">
          {misfits === 1 ? "1 item may not fit" : `${misfits} items may not fit`} your vehicle.
        </p>
      )}
      <SummaryTotals subtotal={cart.subtotal} discount={cart.bundleSaving} />
    </div>
  )
}
