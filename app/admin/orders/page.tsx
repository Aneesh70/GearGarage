import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"

import { OrderStatusBadge } from "@/components/shop/order-status-badge"
import { buttonVariants } from "@/components/ui/button"
import { listAllOrders } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"
import { formatDate, formatRupees } from "@/lib/format"
import { ORDER_STATUSES } from "@/lib/order-status"
import { formatOrderNumber } from "@/lib/orders"
import { cn } from "@/lib/utils"
import { adminOrdersQuerySchema } from "@/lib/validation/admin"
import { RowsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Admin: Orders" }

const FILTERS = [{ value: undefined, label: "All" }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))]

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin("/admin/orders")
  const query = adminOrdersQuerySchema.safeParse(await searchParams)
  const status = query.success ? query.data.status : undefined
  return (
    <Suspense key={status ?? "all"} fallback={<RowsSkeleton label="orders" />}>
      <Content status={status} />
    </Suspense>
  )
}

async function Content({ status }: { status: (typeof ORDER_STATUSES)[number] | undefined }) {
  const orders = await listAllOrders(status)

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Orders</h1>
      <nav aria-label="Filter by status" className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((filter) => {
          const current = filter.value === status
          return (
            <Link
              key={filter.label}
              href={filter.value ? `/admin/orders?status=${filter.value}` : "/admin/orders"}
              aria-current={current ? "true" : undefined}
              className={cn(
                buttonVariants({ variant: current ? "default" : "outline" }),
                "h-11 px-4",
              )}
            >
              {filter.label}
            </Link>
          )
        })}
      </nav>

      {orders.length === 0 ? (
        <p className="text-muted-foreground">No orders found.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li
              key={order.id}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-surface p-4 md:grid-cols-[8rem_1fr_7rem_6rem_auto_auto]"
            >
              <p className="font-medium">#{formatOrderNumber(order.id)}</p>
              <p className="order-3 text-sm text-muted-foreground md:order-none">{order.user.name}</p>
              <p className="order-4 text-sm text-muted-foreground md:order-none">{formatDate(order.createdAt)}</p>
              <p className="tabular order-2 col-start-2 row-start-1 text-right font-semibold md:order-none md:col-start-auto md:row-start-auto md:text-left">
                {formatRupees(order.total)}
              </p>
              <div className="order-5 md:order-none">
                <OrderStatusBadge status={order.status} />
              </div>
              <Link
                href={`/admin/orders/${order.id}`}
                aria-label={`View order ${formatOrderNumber(order.id)}`}
                className={cn(buttonVariants({ variant: "outline" }), "order-6 h-11 md:order-none")}
              >
                View
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
