import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { requireAdmin } from "@/lib/auth/guards"
import { listCoupons } from "@/lib/coupons"
import { formatDate, formatRupees } from "@/lib/format"
import { cn } from "@/lib/utils"
import { RowsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Admin: Coupons" }

export default async function AdminCouponsPage() {
  await requireAdmin("/admin/coupons")
  return (
    <Suspense fallback={<RowsSkeleton label="coupons" />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const coupons = await listCoupons()

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Coupons</h1>
        <Link href="/admin/coupons/new" className={cn(buttonVariants(), "h-11")}>
          + Add coupon
        </Link>
      </div>
      {coupons.length === 0 ? (
        <p className="text-muted-foreground">No coupons yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {coupons.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3">
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-base font-medium break-words">{c.code}</p>
                <p className="text-muted-foreground">
                  {c.percentOff !== null ? `${c.percentOff}% off` : `${formatRupees(c.amountOff ?? 0)} off`}
                  {c.minOrder > 0 && ` · from ${formatRupees(c.minOrder)}`}
                  {` · until ${formatDate(c.expiresAt)}`}
                  {c.oneUsePerUser ? " · one use per user" : " · unlimited use"}
                  {` · used ${c.used} ${c.used === 1 ? "time" : "times"}`}
                </p>
                <p className={c.expired ? "text-muted-foreground" : "text-success"}>{c.expired ? "Expired" : "Active"}</p>
              </div>
              <Link href={`/admin/coupons/${c.id}`} aria-label={`Edit ${c.code}`} className={cn(buttonVariants({ variant: "outline" }), "h-11 min-w-16")}>
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
