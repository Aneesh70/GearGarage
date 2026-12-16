import { AlertTriangle } from "lucide-react"
import Link from "next/link"

type Props = {
  count: number
  vehicleLabel: string
  // Checkout names the items and links back to the cart; the cart shows them line by line already.
  names?: string[]
  showEditCart?: boolean
}

// A warning only (docs/design/05, section 7): the shopper can still buy.
export function FitWarningBanner({ count, vehicleLabel, names, showEditCart }: Props) {
  if (count === 0) return null
  const one = count === 1
  return (
    <div role="note" className="mb-4 flex gap-3 rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
      <div className="min-w-0 break-words">
        <p>
          {one ? "1 item in your cart does" : `${count} items in your cart do`} not fit your {vehicleLabel}. You can still
          buy {one ? "it" : "them"}, but check the compatible vehicles first.
        </p>
        {names && (
          <ul className="mt-1 list-disc pl-5">
            {names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        )}
        {showEditCart && (
          <Link href="/cart" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
            Edit cart
          </Link>
        )}
      </div>
    </div>
  )
}
