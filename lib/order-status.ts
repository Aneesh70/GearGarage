// Orders only move forward, one step at a time: placed -> shipped -> delivered (docs/design/05, section 11).
export const ORDER_STATUSES = ["placed", "shipped", "delivered"] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

// The only status an order may move to next, or null when it is already delivered.
export function nextStatus(current: OrderStatus): OrderStatus | null {
  return ORDER_STATUSES[ORDER_STATUSES.indexOf(current) + 1] ?? null
}
