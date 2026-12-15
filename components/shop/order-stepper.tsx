import { Check } from "lucide-react"

import type { OrderListItem } from "@/lib/orders"
import { cn } from "@/lib/utils"

const STEPS = [
  { status: "placed", label: "Placed" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
] as const

// Placed > Shipped > Delivered. Vertical on phones, horizontal from 768 px.
export function OrderStepper({ status }: { status: OrderListItem["status"] }) {
  const current = STEPS.findIndex((step) => step.status === status)

  return (
    <ol aria-label="Order progress" className="flex flex-col gap-3 md:flex-row md:items-center md:gap-0">
      {STEPS.map((step, index) => {
        const done = index < current
        const isCurrent = index === current
        return (
          <li
            key={step.status}
            aria-current={isCurrent ? "step" : undefined}
            className={cn("flex items-center gap-2 md:flex-1", index < STEPS.length - 1 && "md:after:mx-3 md:after:h-px md:after:flex-1 md:after:bg-border")}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                done && "border-success bg-success/15 text-success",
                isCurrent && "border-primary bg-primary text-primary-foreground",
                !done && !isCurrent && "border-border text-muted-foreground",
              )}
            >
              {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn("text-sm", isCurrent ? "font-semibold" : "text-muted-foreground")}>
              {step.label}
              {isCurrent && <span className="sr-only"> (current step)</span>}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
