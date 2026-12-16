import { CheckCircle2 } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { buttonVariants } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/guards"
import { formatCalendarDate, formatRupees } from "@/lib/format"
import { formatOrderNumber, getOrderForUser } from "@/lib/orders"
import { cn } from "@/lib/utils"
import { positiveIdSchema } from "@/lib/validation/garage"

export const metadata: Metadata = { title: "Order placed" }

export default async function SuccessPage({ params }: PageProps<"/checkout/success/[orderId]">) {
  const { orderId: rawId } = await params
  const user = await requireUser(`/checkout/success/${rawId}`)

  // Another user's order, a missing order and a bad id all look the same: not found.
  const id = positiveIdSchema.safeParse(rawId)
  if (!id.success) notFound()
  const order = await getOrderForUser(user.id, id.data)
  if (!order) notFound()

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-success/15 text-success">
        <CheckCircle2 className="size-8" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-semibold">Payment successful</h1>
      <p className="text-lg">Order #{formatOrderNumber(order.id)} placed.</p>
      <p className="tabular text-muted-foreground">
        Total {formatRupees(order.total)}
        {order.installationFee > 0 && order.installDate && <> · Installation on {formatCalendarDate(order.installDate)}</>}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Link href={`/orders/${order.id}`} className={cn(buttonVariants(), "h-11")}>
          View order
        </Link>
        <Link href="/products" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
          Continue shopping
        </Link>
      </div>
    </div>
  )
}
