import { CheckCircle2, Package, Truck } from "lucide-react"

import type { OrderListItem } from "@/lib/orders"
import { cn } from "@/lib/utils"

type Status = OrderListItem["status"]

// Placed is neutral, Shipped uses the accent, Delivered uses the success colour (docs/design/01).
// Each has an icon and a word, so colour is never the only signal.
const STATUS: Record<Status, { label: string; Icon: typeof Package; className: string }> = {
  placed: { label: "Placed", Icon: Package, className: "bg-surface-raised text-foreground" },
  shipped: { label: "Shipped", Icon: Truck, className: "bg-primary/15 text-primary" },
  delivered: { label: "Delivered", Icon: CheckCircle2, className: "bg-success/15 text-success" },
}

export function OrderStatusBadge({ status }: { status: Status }) {
  const { label, Icon, className } = STATUS[status]
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium", className)}>
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  )
}
