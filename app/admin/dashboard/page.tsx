import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { requireAdmin } from "@/lib/auth/guards"
import { getDashboard } from "@/lib/dashboard"
import { formatRupees } from "@/lib/format"
import { cn } from "@/lib/utils"
import { RowsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Admin: Dashboard" }

const cardClass = "rounded-lg border border-border bg-surface p-4"

export default async function AdminDashboardPage() {
  await requireAdmin("/admin/dashboard")
  return (
    <Suspense fallback={<RowsSkeleton label="the dashboard" />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const data = await getDashboard()

  const stats = [
    { label: "Revenue", value: formatRupees(data.revenue), note: "All orders" },
    { label: "Orders", value: String(data.orderCount), note: "All orders" },
    { label: "Products", value: String(data.productCount), note: "Visible in the store" },
    { label: "Low stock", value: String(data.lowStock.length), note: "5 units or fewer" },
  ]

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>

      <dl className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={cn(cardClass, "min-w-0")}>
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="tabular mt-1 text-2xl font-semibold break-words">{stat.value}</dd>
            <dd className="text-xs text-muted-foreground">{stat.note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-8 md:grid-cols-2">
        <section aria-labelledby="top-heading">
          <h2 id="top-heading" className="mb-3">
            Top 5 products
          </h2>
          {data.topProducts.length === 0 ? (
            <p className="text-muted-foreground">No sales yet.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {data.topProducts.map((product, index) => (
                <li key={product.productId} className={cn(cardClass, "flex items-center gap-3")}>
                  <span className="tabular w-6 shrink-0 text-muted-foreground" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-medium">{product.name}</span>
                    {!product.isActive && <span className="text-xs text-muted-foreground">Hidden</span>}
                  </span>
                  <span className="tabular shrink-0 text-sm">{product.units} sold</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="low-heading">
          <h2 id="low-heading" className="mb-3">
            Low stock
          </h2>
          {data.lowStock.length === 0 ? (
            <p className="text-muted-foreground">Nothing is low.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.lowStock.map((product) => (
                <li key={product.id} className={cn(cardClass, "flex items-center gap-3")}>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-medium">{product.name}</span>
                    <span className={cn("text-sm", product.stock === 0 ? "text-destructive" : "text-warning")}>
                      {product.stock === 0 ? "Out of stock" : `${product.stock} left`}
                    </span>
                  </span>
                  <Link
                    href={`/admin/products/${product.id}`}
                    aria-label={`Edit ${product.name}`}
                    className={cn(buttonVariants({ variant: "outline" }), "h-11 min-w-16 shrink-0")}
                  >
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
