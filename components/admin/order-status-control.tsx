"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { adminRequest } from "@/components/admin/request"
import { Button } from "@/components/ui/button"
import { nextStatus, type OrderStatus } from "@/lib/order-status"
import { Spinner } from "@/components/shop/skeletons"

const LABEL: Record<OrderStatus, string> = { placed: "Placed", shipped: "Shipped", delivered: "Delivered" }

// One button that moves the order to its next status; there is no way back (the server also refuses).
export function OrderStatusControl({ orderId, status }: { orderId: number; status: OrderStatus }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const next = nextStatus(status)

  if (!next) return <p className="text-sm text-muted-foreground">This order is delivered. No further changes.</p>

  async function advance() {
    if (!next) return
    setBusy(true)
    const result = await adminRequest("PATCH", `/api/admin/orders/${orderId}/status`, { status: next })
    setBusy(false)
    if (!result.ok) return void toast.error(result.message)
    toast.success("Order status updated")
    router.refresh()
  }

  return (
    <Button onClick={advance} disabled={busy} className="h-11 px-5">
      {busy && <Spinner />}
      {busy ? "Updating..." : `Mark as ${LABEL[next].toLowerCase()}`}
    </Button>
  )
}
