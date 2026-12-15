import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

import { OrderStatusControl } from "@/components/admin/order-status-control"
import { OrderStatusBadge } from "@/components/shop/order-status-badge"
import { OrderStepper } from "@/components/shop/order-stepper"
import { getAdminOrder } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"
import { formatCalendarDate, formatDate, formatRupees } from "@/lib/format"
import { isExternalImage } from "@/lib/image"
import { formatOrderNumber } from "@/lib/orders"
import { positiveIdSchema } from "@/lib/validation/garage"

export const metadata: Metadata = { title: "Admin: Order" }

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id: rawId } = await params
  await requireAdmin(`/admin/orders/${rawId}`)

  const id = positiveIdSchema.safeParse(rawId)
  if (!id.success) notFound()
  const order = await getAdminOrder(id.data)
  if (!order) notFound()

  return (
    <div className="max-w-3xl">
      <p className="mb-2 text-sm">
        <Link href="/admin/orders" className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground">
          &larr; All orders
        </Link>
      </p>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Order #{formatOrderNumber(order.id)}</h1>
          <p className="text-sm text-muted-foreground">
            {order.user.name} · placed on {formatDate(order.createdAt)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="mb-4 rounded-lg border border-border bg-surface p-4">
        <OrderStepper status={order.status} />
      </div>
      <div className="mb-8">
        <OrderStatusControl orderId={order.id} status={order.status} />
      </div>

      <h2 className="mb-3">Items</h2>
      <ul className="mb-8 divide-y divide-border rounded-lg border border-border bg-surface">
        {order.items.map((item) => (
          <li key={item.product.id} className="flex items-center gap-3 p-3">
            <span className="relative size-14 shrink-0 overflow-hidden rounded bg-surface-raised">
              <Image src={item.product.imageUrl} unoptimized={isExternalImage(item.product.imageUrl)} alt="" fill sizes="56px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2">{item.product.name}</span>
              <span className="block text-sm text-muted-foreground">
                x{item.quantity} at {formatRupees(item.priceAtPurchase)}
              </span>
            </span>
            <span className="tabular shrink-0 font-medium">{formatRupees(item.priceAtPurchase * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <div className="grid gap-8 md:grid-cols-2">
        <section aria-labelledby="totals-heading">
          <h2 id="totals-heading" className="mb-3">
            Payment
          </h2>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular">{formatRupees(order.subtotal)}</dd>
            </div>
            {order.installationFee > 0 && (
              <div className="flex justify-between">
                <dt>Installation{order.installDate ? ` (${formatCalendarDate(order.installDate)})` : ""}</dt>
                <dd className="tabular">{formatRupees(order.installationFee)}</dd>
              </div>
            )}
            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt>Discount</dt>
                <dd className="tabular">-{formatRupees(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular">{formatRupees(order.total)}</dd>
            </div>
            <div className="mt-2 flex justify-between text-muted-foreground">
              <dt>Payment reference</dt>
              <dd className="tabular">{order.paymentRef}</dd>
            </div>
          </dl>
        </section>
        <section aria-labelledby="delivery-heading">
          <h2 id="delivery-heading" className="mb-3">
            Delivery to
          </h2>
          <address className="text-sm not-italic leading-6">
            {order.name}
            <br />
            {order.phone}
            <br />
            {order.address}
            <br />
            {order.city} {order.pincode}
          </address>
        </section>
      </div>
    </div>
  )
}
