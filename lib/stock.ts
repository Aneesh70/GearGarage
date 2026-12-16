// "Only N left" shows at this stock level or below (docs/design/01).
export const LOW_STOCK_AT = 5

export type StockStatus = "out" | "low" | "in"

export function stockStatus(stock: number): StockStatus {
  if (stock <= 0) return "out"
  return stock <= LOW_STOCK_AT ? "low" : "in"
}

// Stock can drop after a line was added. Such a line cannot be ordered until its quantity is
// lowered (checkout would refuse it), so the cart and checkout must say so.
export function isOverStock(line: { available: boolean; quantity: number; stock: number }): boolean {
  return line.available && line.quantity > line.stock
}
