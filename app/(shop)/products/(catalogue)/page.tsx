import { SearchX } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { CatalogueFilters } from "@/components/shop/catalogue-filters"
import { MobileFilters } from "@/components/shop/mobile-filters"
import { Pagination } from "@/components/shop/pagination"
import { ProductCard } from "@/components/shop/product-card"
import { SortSelect } from "@/components/shop/sort-select"
import { buttonVariants } from "@/components/ui/button"
import { listProducts } from "@/lib/products"
import { cn } from "@/lib/utils"
import { vehicleLabel } from "@/lib/vehicle-label"
import { getActiveVehicle } from "@/lib/vehicles"
import { parseCatalogueQueryLenient } from "@/lib/validation/catalogue"

// A search has its own title, so tabs and screen readers can tell the two pages apart.
export async function generateMetadata({ searchParams }: PageProps<"/products">): Promise<Metadata> {
  const { q } = await searchParams
  const text = typeof q === "string" ? q.trim().slice(0, 40) : ""
  return { title: text ? `Search: ${text}` : "Products" }
}

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const raw = await searchParams
  const flat: Record<string, string | undefined> = {}
  for (const [key, value] of Object.entries(raw)) flat[key] = Array.isArray(value) ? value[0] : value

  const query = parseCatalogueQueryLenient(flat)
  const vehicle = await getActiveVehicle()
  const list = await listProducts(query, vehicle?.id ?? null)

  const activeFilters = [query.category, query.min, query.max, query.fit && vehicle ? "fit" : undefined].filter(
    (value) => value !== undefined,
  ).length

  function hrefFor(page: number) {
    const params = new URLSearchParams()
    if (query.q) params.set("q", query.q)
    if (query.category) params.set("category", query.category)
    if (query.min !== undefined) params.set("min", String(query.min))
    if (query.max !== undefined) params.set("max", String(query.max))
    if (query.fit && vehicle) params.set("fit", "1")
    if (query.sort !== "newest") params.set("sort", query.sort)
    if (page > 1) params.set("page", String(page))
    const text = params.toString()
    return text ? `/products?${text}` : "/products"
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Products <span className="tabular text-muted-foreground">({list.total})</span>
        </h1>
        <div className="flex min-w-0 items-center gap-3">
          <div className="md:hidden">
            <MobileFilters activeCount={activeFilters}>
              <CatalogueFilters query={query} hasVehicle={vehicle !== null} idPrefix="m" />
            </MobileFilters>
          </div>
          <SortSelect value={query.sort} />
        </div>
      </div>

      {vehicle ? (
        <p className="mb-4 text-sm text-muted-foreground">
          Matching parts for <strong className="text-foreground">{vehicleLabel(vehicle)}</strong>.
        </p>
      ) : (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
          <p>Add your vehicle to see parts that fit.</p>
          <Link href="/#what-do-you-ride" className={cn(buttonVariants(), "h-11")}>
            Add vehicle
          </Link>
        </div>
      )}

      {query.q && (
        <p className="mb-4 text-sm">
          Results for <strong>&ldquo;{query.q}&rdquo;</strong>.{" "}
          <Link href={hrefFor(1).replace(/([?&])q=[^&]*&?/, "$1").replace(/[?&]$/, "") || "/products"} className="underline">
            Clear search
          </Link>
        </p>
      )}

      <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
        <aside aria-label="Filters" className="hidden md:block">
          <CatalogueFilters query={query} hasVehicle={vehicle !== null} idPrefix="d" />
        </aside>

        <section aria-label="Product list">
          {list.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface px-4 py-16 text-center">
              <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="text-lg font-medium">No parts match these filters</p>
              <Link href="/products" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
                Clear filters
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {list.items.map((product) => (
                <ProductCard key={product.id} product={product} headingLevel="h2" />
              ))}
            </ul>
          )}
          <Pagination page={list.page} pageCount={list.pageCount} hrefFor={hrefFor} />
        </section>
      </div>
    </div>
  )
}
