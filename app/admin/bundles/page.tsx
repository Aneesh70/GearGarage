import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"

import { BundleRowActions } from "@/components/admin/bundle-row-actions"
import { buttonVariants } from "@/components/ui/button"
import { listAdminBundles } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"
import { formatRupees } from "@/lib/format"
import { cn } from "@/lib/utils"
import { RowsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Admin: Bundles" }

export default async function AdminBundlesPage() {
  await requireAdmin("/admin/bundles")
  return (
    <Suspense fallback={<RowsSkeleton label="bundles" />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const bundles = await listAdminBundles()

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Bundles</h1>
        <Link href="/admin/bundles/new" className={cn(buttonVariants(), "h-11")}>
          + Add bundle
        </Link>
      </div>

      {bundles.length === 0 ? (
        <p className="text-muted-foreground">No bundles yet.</p>
      ) : (
        <>
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">Name</th>
                <th scope="col" className="py-2 pr-3 font-medium">Items</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Item total</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Price</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Saving</th>
                <th scope="col" className="py-2 pr-3 font-medium">Status</th>
                <th scope="col" className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bundles.map((b) => (
                <tr key={b.id} className="border-b border-border align-middle">
                  <td className="max-w-xs py-3 pr-3"><span className="line-clamp-2">{b.name}</span></td>
                  <td className="py-3 pr-3">{b.items.length}</td>
                  <td className="tabular py-3 pr-3 text-right">{formatRupees(b.itemTotal)}</td>
                  <td className="tabular py-3 pr-3 text-right">{formatRupees(b.price)}</td>
                  <td className="tabular py-3 pr-3 text-right">{formatRupees(b.saving)}</td>
                  <td className="py-3 pr-3"><span className={b.isActive ? "text-success" : "text-muted-foreground"}>{b.isActive ? "Active" : "Hidden"}</span></td>
                  <td className="py-3"><BundleRowActions id={b.id} name={b.name} isActive={b.isActive} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col gap-3 md:hidden">
            {bundles.map((b) => (
              <li key={b.id} className="rounded-lg border border-border bg-surface p-3">
                <p className="line-clamp-2 font-medium">{b.name}</p>
                <p className="tabular text-sm text-muted-foreground">
                  {b.items.length} items · {formatRupees(b.price)} (saves {formatRupees(b.saving)})
                </p>
                <p className={cn("mb-3 text-sm", b.isActive ? "text-success" : "text-muted-foreground")}>{b.isActive ? "Active" : "Hidden"}</p>
                <BundleRowActions id={b.id} name={b.name} isActive={b.isActive} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
