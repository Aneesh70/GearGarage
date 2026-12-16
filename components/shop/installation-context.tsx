"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

import { formatRupees } from "@/lib/format"
import { INSTALLATION_FEE, orderTotal } from "@/lib/pricing"

// Whether the shopper has ticked "Professional installation" is client state, but the order summary,
// the mobile summary total and the Pay button all need it. This is for display only: the server
// decides the real fee and total when the order is placed.
const InstallationContext = createContext<{ chosen: boolean; setChosen: (value: boolean) => void } | null>(null)

export function InstallationProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState(false)
  return <InstallationContext value={{ chosen, setChosen }}>{children}</InstallationContext>
}

export function useInstallation() {
  const context = useContext(InstallationContext)
  if (!context) throw new Error("useInstallation must be used inside InstallationProvider")
  return context
}

// The total as the page shows it right now, formatted: subtotal plus the fee when chosen.
export function useDisplayTotal(subtotal: number, discount = 0): string {
  const { chosen } = useInstallation()
  return formatRupees(orderTotal({ subtotal, discount, installationFee: chosen ? INSTALLATION_FEE : 0 }))
}

export function LiveTotal({ subtotal, discount = 0 }: { subtotal: number; discount?: number }) {
  return <>{useDisplayTotal(subtotal, discount)}</>
}

// Subtotal, the bundle saving (when there is one), the Installation row (only when chosen) and the
// Total row of the order summary.
export function SummaryTotals({ subtotal, discount = 0 }: { subtotal: number; discount?: number }) {
  const { chosen } = useInstallation()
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
