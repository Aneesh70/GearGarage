import type { Metadata } from "next"
import Link from "next/link"

import { CheckoutForm } from "@/components/shop/checkout-form"
import { InstallationProvider, LiveTotal } from "@/components/shop/installation-context"
import { OrderSummary } from "@/components/shop/order-summary"
import { buttonVariants } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/guards"
import { getCart } from "@/lib/cart"
import { cn } from "@/lib/utils"
import { getActiveVehicle } from "@/lib/vehicles"
import { FitWarningBanner } from "@/components/shop/fit-warning-banner"
import { misfitLines } from "@/lib/fit-warnings"
import { isOverStock } from "@/lib/stock"
import { vehicleLabel } from "@/lib/vehicle-label"

export const metadata: Metadata = { title: "Checkout" }

export default async function CheckoutPage() {
  const user = await requireUser("/checkout")
  const vehicle = await getActiveVehicle()
  const cart = await getCart(user.id, vehicle?.id ?? null)

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-4 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold">Checkout</h1>
        <p className="text-lg text-muted-foreground">Your cart is empty.</p>
        <Link href="/products" className={cn(buttonVariants(), "h-11")}>
          Browse parts
        </Link>
      </div>
    )
  }

  const blocked = cart.lines.some((line) => !line.available || isOverStock(line))
  const label = vehicle ? vehicleLabel(vehicle) : null
  const misfits = misfitLines(cart.lines)

  return (
    <InstallationProvider>
      <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="mb-4 text-2xl font-semibold">Checkout</h1>
        <p className="mb-6 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
          Demo payment. No real money is charged.
        </p>

        {blocked && (
          <p role="alert" className="mb-6 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            Some items in your cart are sold out, unavailable or short of stock.{" "}
            <Link href="/cart" className="underline">
              Update cart
            </Link>{" "}
            to continue.
          </p>
        )}

        {label && (
          <FitWarningBanner count={misfits.length} vehicleLabel={label} names={misfits.map((line) => line.name)} showEditCart />
        )}

        <details className="mb-6 rounded-lg border border-border bg-surface md:hidden">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 py-2 font-medium">
            <span>Order summary</span>
            <span className="tabular">
              <LiveTotal subtotal={cart.subtotal} discount={cart.bundleSaving} />
            </span>
          </summary>
          <div className="border-t border-border p-4">
            <OrderSummary cart={cart} vehicleLabel={label} />
          </div>
        </details>

        <div className="grid gap-8 md:grid-cols-[1fr_20rem] lg:grid-cols-[1fr_24rem]">
          <CheckoutForm subtotal={cart.subtotal} discount={cart.bundleSaving} blocked={blocked} />
          <aside aria-labelledby="summary-heading" className="hidden h-fit rounded-lg border border-border bg-surface p-4 md:block">
            <h2 id="summary-heading" className="mb-4">
              Order summary
            </h2>
            <OrderSummary cart={cart} vehicleLabel={label} />
          </aside>
        </div>
      </div>
    </InstallationProvider>
  )
}
