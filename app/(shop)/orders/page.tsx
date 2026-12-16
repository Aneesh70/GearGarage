import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"

import { OrderStatusBadge } from "@/components/shop/order-status-badge"
import { buttonVariants } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/guards"
import { formatDate, formatRupees } from "@/lib/format"
import { formatOrderNumber, listOrders } from "@/lib/orders"
import { cn } from "@/lib/utils"
import { RowsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Your orders" }

export default async function OrdersPage() {
  const user = await requireUser("/orders")
  return (
    <Suspense fallback={<RowsSkeleton label="your orders" className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8" />}>
      <Content userId={user.id} />
    </Suspense>
  )
}

async function Content({ userId }: { userId: number }) {
  const orders = await listOrders(userId)

  if (orders.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-4 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold">Your orders</h1>
        <p className="text-lg text-muted-foreground">No orders yet.</p>
        <Link href="/products" className={cn(buttonVariants(), "h-11")}>
          Browse parts
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-semibold">Your orders</h1>
      <ul className="flex flex-col gap-3">
        {orders.map((order) => (
          <li
            key={order.id}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-surface p-4 md:grid-cols-[10rem_8rem_6rem_1fr_auto]"
          >
            <p className="font-medium">#{formatOrderNumber(order.id)}</p>
            <p className="order-3 text-sm text-muted-foreground md:order-none">{formatDate(order.createdAt)}</p>
            <p className="tabular order-4 text-sm text-muted-foreground md:order-none">
              {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
            </p>
            <p className="tabular order-2 col-start-2 row-start-1 text-right font-semibold md:order-none md:col-start-auto md:row-start-auto md:text-left">
              {formatRupees(order.total)}
            </p>
            <div className="order-5 flex items-center gap-3 md:order-none">
              <OrderStatusBadge status={order.status} />
            </div>
            <Link
              href={`/orders/${order.id}`}
              aria-label={`View order ${formatOrderNumber(order.id)}`}
              className={cn(buttonVariants({ variant: "outline" }), "order-6 h-11 md:order-none")}
            >
              View
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
