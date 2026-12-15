// The only place totals are computed (CLAUDE.md). Amounts are whole rupees.
// Step 2.7 adds installation, coupon and bundle saving here; for now: the cart subtotal.

export type PricedLine = { price: number; quantity: number }

export function cartSubtotal(lines: PricedLine[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
}

// Professional installation, once per order (step S-4 turns this on at checkout).
export const INSTALLATION_FEE = 299

// Hooks for later steps: `discount` is the bundle saving plus any coupon, `installationFee` is
// INSTALLATION_FEE when installation is chosen. Until then checkout passes neither.
export function orderTotal(parts: { subtotal: number; discount?: number; installationFee?: number }): number {
  const { subtotal, discount = 0, installationFee = 0 } = parts
  return Math.max(0, subtotal - discount + installationFee)
}
