// Ranking for the admin dashboard (O-5), kept free of the database so it can be tested.
export const TOP_PRODUCTS = 5

export type SoldLine = { productId: number; quantity: number; priceAtPurchase: number }
export type ProductSales = { productId: number; units: number; revenue: number }

// Most units first; ties are broken by money taken, then by id, so the order never changes by itself.
// Money is price at purchase times quantity (before any bundle saving, which belongs to the order).
export function topSellers(lines: SoldLine[], limit = TOP_PRODUCTS): ProductSales[] {
  const byProduct = new Map<number, ProductSales>()
  for (const line of lines) {
    const row = byProduct.get(line.productId) ?? { productId: line.productId, units: 0, revenue: 0 }
    row.units += line.quantity
    row.revenue += line.quantity * line.priceAtPurchase
    byProduct.set(line.productId, row)
  }
  return [...byProduct.values()]
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue || a.productId - b.productId)
    .slice(0, limit)
}
