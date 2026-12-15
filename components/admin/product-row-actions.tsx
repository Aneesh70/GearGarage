"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { adminRequest } from "@/components/admin/request"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Props = { id: number; name: string; isActive: boolean }

// Edit, Hide or Show, and Delete (two clicks). A product with orders is hidden instead of deleted.
export function ProductRowActions({ id, name, isActive }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  async function toggle() {
    setBusy(true)
    const result = await adminRequest("PATCH", `/api/admin/products/${id}`, { isActive: !isActive })
    setBusy(false)
    if (!result.ok) return void toast.error(result.message)
    toast.success(isActive ? `${name} is now hidden` : `${name} is now visible`)
    router.refresh()
  }

  async function remove() {
    setBusy(true)
    const result = await adminRequest<{ hidden: boolean }>("DELETE", `/api/admin/products/${id}`)
    setBusy(false)
    setConfirming(false)
    if (!result.ok) return void toast.error(result.message)
    toast.success(result.data.hidden ? `${name} has orders, so it was hidden instead of deleted` : `${name} was deleted`)
    router.refresh()
  }

  if (confirming) {
    return (
      <div role="group" aria-label={`Confirm deleting ${name}`} className="flex flex-wrap items-center gap-2">
        <span className="text-sm">Delete this product?</span>
        <Button variant="destructive" className="h-11" disabled={busy} onClick={remove}>
          Yes, delete
        </Button>
        <Button variant="outline" className="h-11" disabled={busy} onClick={() => setConfirming(false)}>
          Cancel
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`/admin/products/${id}`} aria-label={`Edit ${name}`} className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
        Edit
      </Link>
      <Button variant="outline" className="h-11" disabled={busy} onClick={toggle} aria-label={`${isActive ? "Hide" : "Show"} ${name}`}>
        {isActive ? "Hide" : "Show"}
      </Button>
      <Button variant="outline" className="h-11" disabled={busy} onClick={() => setConfirming(true)} aria-label={`Delete ${name}`}>
        Delete
      </Button>
    </div>
  )
}
