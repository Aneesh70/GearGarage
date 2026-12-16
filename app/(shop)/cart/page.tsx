import { AlertTriangle } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { CartBundles } from "@/components/shop/cart-bundles"
import { CartLine } from "@/components/shop/cart-line"
import { buttonVariants } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/guards"
import { getCart } from "@/lib/cart"
import { formatRupees } from "@/lib/format"
import { cn } from "@/lib/utils"
import { vehicleLabel } from "@/lib/vehicle-label"
import { getActiveVehicle } from "@/lib/vehicles"

export const metadata: Metadata = { title: "Your cart" }

export default async function CartPage() {
  const user = await requireUser("/cart")
  const vehicle = await getActiveVehicle()
  const cart = await getCart(user.id, vehicle?.id ?? null)
  const label = vehicle ? vehicleLabel(vehicle) : null

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-4 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold">Your cart</h1>
        <p className="text-lg text-muted-foreground">
          {label ? `Your cart is empty. Find parts for your ${label}.` : "Your cart is empty. Find parts for your ride."}
        </p>
        <Link href={label ? "/products?fit=1" : "/products"} className={cn(buttonVariants(), "h-11")}>
          Browse parts
        </Link>
      </div>
    )
  }

  const hasUnavailable = cart.lines.some((line) => !line.available)
  const misfits = cart.lines.filter((line) => line.available && line.fit === "no-fit").length

  const checkout = hasUnavailable ? (
    <span
      aria-disabled="true"
      className={cn(buttonVariants(), "h-11 w-full cursor-not-allowed justify-center opacity-50")}
    >
      Proceed to checkout
    </span>
  ) : (
    <Link href="/checkout" className={cn(buttonVariants(), "h-11 w-full justify-center")}>
      Proceed to checkout
    </Link>
  )

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-semibold">
        Your cart{" "}
        <span className="tabular text-muted-foreground">
          ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"})
        </span>
      </h1>

      {misfits > 0 && label && (
        <div role="note" className="mb-4 flex gap-3 rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <p>
            {misfits === 1 ? "1 item in your cart does" : `${misfits} items in your cart do`} not fit your {label}.
            You can still buy {misfits === 1 ? "it" : "them"}, but check the compatible vehicles first.
          </p>
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-[1fr_20rem] lg:grid-cols-[1fr_22rem]">
        <div>
          <CartBundles bundles={cart.bundles} />
          <ul className="flex flex-col gap-3">
            {cart.lines.map((line) => (
              <CartLine key={line.productId} line={line} vehicleLabel={label} />
            ))}
          </ul>
        </div>

        <aside aria-labelledby="summary-heading" className="hidden h-fit rounded-lg border border-border bg-surface p-4 md:block">
          <h2 id="summary-heading" className="mb-4">
            Order summary
          </h2>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular">{formatRupees(cart.subtotal)}</dd>
            </div>
            {cart.bundleSaving > 0 && (
              <div className="flex justify-between text-success">
                <dt>Bundle saving</dt>
                <dd className="tabular">-{formatRupees(cart.bundleSaving)}</dd>
              </div>
            )}
            <p className="text-muted-foreground">Installation (optional) can be added at checkout.</p>
            <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular">{formatRupees(cart.total)}</dd>
            </div>
          </dl>
          {hasUnavailable && (
            <p className="mt-3 text-sm text-destructive">Remove unavailable items to continue.</p>
          )}
          <div className="mt-4">{checkout}</div>
        </aside>
      </div>

      <div
        data-sticky-bar
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-border bg-surface px-4 py-3 md:hidden"
      >
        <div>
          <p className="text-xs text-muted-foreground">Total</p>
          <p className="tabular text-lg font-semibold">{formatRupees(cart.total)}</p>
        </div>
        <div className="flex-1">{checkout}</div>
      </div>
    </div>
  )
}
