// The only place totals are computed (CLAUDE.md). Amounts are whole rupees.
// Subtotal, bundle saving, coupon, installation fee and total.

export type PricedLine = { price: number; quantity: number }

export function cartSubtotal(lines: PricedLine[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
}

// Professional installation, once per order (step S-4 turns this on at checkout).
export const INSTALLATION_FEE = 299

// `discount` is the bundle saving plus any coupon, `installationFee` is INSTALLATION_FEE when
// installation is chosen.
export function orderTotal(parts: { subtotal: number; discount?: number; installationFee?: number }): number {
  const { subtotal, discount = 0, installationFee = 0 } = parts
  return Math.max(0, subtotal - discount + installationFee)
}

// What a coupon takes off (O-7): a percentage of the subtotal rounded down to whole rupees, or a
// fixed amount. Never more than what is left after the bundle saving; installation is not discounted.
export function couponDiscount(
  coupon: { percentOff: number | null; amountOff: number | null },
  subtotal: number,
  bundleSaving = 0,
): number {
  const raw = coupon.percentOff !== null ? Math.floor((subtotal * coupon.percentOff) / 100) : (coupon.amountOff ?? 0)
  return Math.max(0, Math.min(raw, subtotal - bundleSaving))
}

export type PricedBundle = {
  id: number
  // The bundle's own price for one set.
  price: number
  // How many sets of this bundle the shopper added.
  quantity: number
  items: { productId: number; price: number; quantity: number }[]
}

export type BundleSaving = { bundleId: number; sets: number; saving: number }

// Saving of one set: what the items cost on their own minus the bundle price, never below 0
// (a later price rise on an item must not turn the saving negative).
export function setSaving(bundle: Pick<PricedBundle, "price" | "items">): number {
  return Math.max(0, bundle.items.reduce((sum, item) => sum + item.price * item.quantity, 0) - bundle.price)
}

// The bundle saving of a cart (S-5). `available` is how many units of each product the cart can
// really deliver (lines the shopper can buy, capped at stock). A bundle saves only for complete
// sets still in the cart: remove an item and the saving for that bundle shrinks or disappears.
// Bundles are taken in id order from one shared pool, so two bundles that contain the same product
// cannot both claim the same unit.
export function bundleSaving(bundles: PricedBundle[], available: Map<number, number>): { total: number; bundles: BundleSaving[] } {
  const pool = new Map(available)
  const result: BundleSaving[] = []
  for (const bundle of [...bundles].sort((a, b) => a.id - b.id)) {
    if (bundle.items.length === 0 || bundle.quantity < 1) continue
    const sets = Math.min(
      bundle.quantity,
      ...bundle.items.map((item) => Math.floor((pool.get(item.productId) ?? 0) / item.quantity)),
    )
    if (sets > 0) {
      for (const item of bundle.items) pool.set(item.productId, (pool.get(item.productId) ?? 0) - sets * item.quantity)
    }
    result.push({ bundleId: bundle.id, sets, saving: sets * setSaving(bundle) })
  }
  return { total: result.reduce((sum, row) => sum + row.saving, 0), bundles: result }
}
