"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

import { formatRupees } from "@/lib/format"
import { INSTALLATION_FEE, orderTotal } from "@/lib/pricing"

// The installation tick and the applied coupon are client state, but the order summary, the mobile
// summary total and the Pay button all need them. This is for display only: the server decides the
// real fee, discount and total when the order is placed.

// `subtotal` is what the preview was worked out on: if the cart changes, the preview no longer counts.
export type CouponPreview = { code: string; discount: number; subtotal: number }

type CheckoutChoices = {
  chosen: boolean
  setChosen: (value: boolean) => void
  coupon: CouponPreview | null
  setCoupon: (value: CouponPreview | null) => void
}

const InstallationContext = createContext<CheckoutChoices | null>(null)

export function InstallationProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState(false)
  const [coupon, setCoupon] = useState<CouponPreview | null>(null)
  return <InstallationContext value={{ chosen, setChosen, coupon, setCoupon }}>{children}</InstallationContext>
}

export function useInstallation() {
  const context = useContext(InstallationContext)
  if (!context) throw new Error("useInstallation must be used inside InstallationProvider")
  return context
}

// The total as the page shows it right now, formatted: subtotal less the savings, plus the fee when
// chosen. `discount` is the bundle saving; the coupon comes from the context.
export function useDisplayTotal(subtotal: number, discount = 0): string {
  const { chosen, coupon } = useInstallation()
  const couponOff = coupon?.subtotal === subtotal ? coupon.discount : 0
  return formatRupees(orderTotal({ subtotal, discount: discount + couponOff, installationFee: chosen ? INSTALLATION_FEE : 0 }))
}

export function LiveTotal({ subtotal, discount = 0 }: { subtotal: number; discount?: number }) {
  return <>{useDisplayTotal(subtotal, discount)}</>
}

// Subtotal, bundle saving, coupon discount, installation (each only when it applies) and total,
// in the order of the wireframe.
export function SummaryTotals({ subtotal, discount = 0 }: { subtotal: number; discount?: number }) {
  const { chosen, coupon } = useInstallation()
  const total = useDisplayTotal(subtotal, discount)
  return (
    <dl className="flex flex-col gap-2 border-t border-border pt-3">
      <div className="flex justify-between">
        <dt>Subtotal</dt>
        <dd className="tabular">{formatRupees(subtotal)}</dd>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-success">
          <dt>Bundle saving</dt>
          <dd className="tabular">-{formatRupees(discount)}</dd>
        </div>
      )}
      {coupon?.subtotal === subtotal && (
        <div className="flex justify-between text-success">
          <dt>Coupon discount</dt>
          <dd className="tabular">-{formatRupees(coupon.discount)}</dd>
        </div>
      )}
      {chosen && (
        <div className="flex justify-between">
          <dt>Installation</dt>
          <dd className="tabular">{formatRupees(INSTALLATION_FEE)}</dd>
        </div>
      )}
      <div className="flex justify-between text-base font-semibold">
        <dt>Total</dt>
        <dd className="tabular" aria-live="polite">
          {total}
        </dd>
      </div>
    </dl>
  )
}
