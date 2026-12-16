import type { Metadata } from "next"
import { Suspense } from "react"
import Image from "next/image"
import Link from "next/link"

import { ProductRowActions } from "@/components/admin/product-row-actions"
import { buttonVariants } from "@/components/ui/button"
import { listAdminProducts } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"
import { formatRupees } from "@/lib/format"
import { isExternalImage } from "@/lib/image"
import { stockStatus } from "@/lib/stock"
import { cn } from "@/lib/utils"
import { adminProductsQuerySchema } from "@/lib/validation/admin"
import { CATEGORY_LABELS } from "@/lib/validation/catalogue"
import { RowsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Admin: Products" }

function StatusText({ isActive, stock }: { isActive: boolean; stock: number }) {
  const level = stockStatus(stock)
  return (
    <span className="flex flex-col gap-0.5 text-sm">
      <span className={isActive ? "text-success" : "text-muted-foreground"}>{isActive ? "Active" : "Hidden"}</span>
      {level !== "in" && <span className="text-warning">{level === "out" ? "Out of stock" : "Low stock"}</span>}
    </span>
  )
}

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin("/admin/products")
  const query = adminProductsQuerySchema.safeParse(await searchParams)
  const q = query.success ? query.data.q : undefined
  return (
    <Suspense key={q ?? ""} fallback={<RowsSkeleton label="products" />}>
      <Content q={q} />
    </Suspense>
  )
}

async function Content({ q }: { q: string | undefined }) {
  const products = await listAdminProducts(q)

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link href="/admin/products/new" className={cn(buttonVariants(), "h-11")}>
          + Add product
        </Link>
      </div>

      <form role="search" aria-label="Products" className="mb-6 flex gap-2">
        <label htmlFor="admin-search" className="sr-only">
          Search products
        </label>
        <input
          id="admin-search"
          name="q"
          type="search"
          defaultValue={q ?? ""}
          placeholder="Search by name"
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:max-w-sm dark:bg-input/30"
        />
        <button type="submit" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
          Search
        </button>
      </form>

      {products.length === 0 ? (
        <p className="text-muted-foreground">No products found.</p>
      ) : (
        <>
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">Image</th>
                <th scope="col" className="py-2 pr-3 font-medium">Name</th>
                <th scope="col" className="py-2 pr-3 font-medium">Category</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Price</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Stock</th>
                <th scope="col" className="py-2 pr-3 font-medium">Status</th>
                <th scope="col" className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-border align-middle">
                  <td className="py-3 pr-3">
                    <span className="relative block size-12 overflow-hidden rounded bg-surface-raised">
                      <Image src={p.imageUrl} unoptimized={isExternalImage(p.imageUrl)} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                  </td>
                  <td className="max-w-xs py-3 pr-3">
                    <span className="line-clamp-2">{p.name}</span>
                  </td>
                  <td className="py-3 pr-3">{CATEGORY_LABELS[p.category]}</td>
                  <td className="tabular py-3 pr-3 text-right">{formatRupees(p.price)}</td>
                  <td className="tabular py-3 pr-3 text-right">{p.stock}</td>
                  <td className="py-3 pr-3">
                    <StatusText isActive={p.isActive} stock={p.stock} />
                  </td>
                  <td className="py-3">
                    <ProductRowActions id={p.id} name={p.name} isActive={p.isActive} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col gap-3 md:hidden">
            {products.map((p) => (
              <li key={p.id} className="rounded-lg border border-border bg-surface p-3">
                <div className="mb-3 flex gap-3">
                  <span className="relative block size-16 shrink-0 overflow-hidden rounded bg-surface-raised">
                    <Image src={p.imageUrl} unoptimized={isExternalImage(p.imageUrl)} alt="" fill sizes="64px" className="object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium">{p.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {CATEGORY_LABELS[p.category]} · {formatRupees(p.price)} · {p.stock} in stock
                    </p>
                    <StatusText isActive={p.isActive} stock={p.stock} />
                  </div>
                </div>
                <ProductRowActions id={p.id} name={p.name} isActive={p.isActive} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
