// The only place totals are computed (CLAUDE.md). Amounts are whole rupees.
// Step 2.7 adds installation, coupon and bundle saving here; for now: the cart subtotal.

export type PricedLine = { price: number; quantity: number }

export function cartSubtotal(lines: PricedLine[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
}
