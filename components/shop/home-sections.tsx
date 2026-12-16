import Link from "next/link"
import type { ReactNode } from "react"

import { BundleCard } from "@/components/shop/bundle-card"
import { ProductCard } from "@/components/shop/product-card"
import type { BundleView } from "@/lib/bundles"
import type { ProductCardData } from "@/lib/products"
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/validation/catalogue"

const sectionClass = "flex flex-col gap-4"
const seeAllClass = "inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"

// A row of cards: it scrolls sideways on a phone (focusable so the keyboard can scroll it) and
// becomes a grid from the md breakpoint. `relative` makes it the container of the cards' hidden
// screen-reader text, so that text is clipped with the row instead of widening the page.
function CardRow({ labelledBy, columns, children }: { labelledBy: string; columns: string; children: ReactNode }) {
  return (
    <div
      role="region"
      aria-labelledby={labelledBy}
      tabIndex={0}
      className="relative -mx-4 overflow-x-auto px-4 pb-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:-mx-6 sm:px-6 md:mx-0 md:overflow-visible md:px-0 md:pb-0"
    >
      <ul className={`flex snap-x gap-4 md:grid ${columns} [&>li]:w-64 [&>li]:shrink-0 [&>li]:snap-start md:[&>li]:w-auto`}>
        {children}
      </ul>
    </div>
  )
}

export function CategoryLinks() {
  return (
    <section aria-labelledby="categories-heading" className={sectionClass}>
      <h2 id="categories-heading">Shop by category</h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {CATEGORIES.map((category) => (
          <li key={category}>
            <Link
              href={`/products?category=${category}`}
              className="flex min-h-14 items-center justify-center rounded-lg border border-border bg-surface px-3 text-center font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {CATEGORY_LABELS[category]}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FeaturedBundles({
  bundles,
  isLoggedIn,
  vehicleLabel,
}: {
  bundles: BundleView[]
  isLoggedIn: boolean
  vehicleLabel: string | null
}) {
  if (bundles.length === 0) return null
  return (
    <section aria-labelledby="bundles-heading" className={sectionClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="bundles-heading">Bundles that save you more</h2>
        <Link href="/bundles" className={seeAllClass}>
          See all bundles
        </Link>
      </div>
      <CardRow labelledBy="bundles-heading" columns="md:grid-cols-3">
        {bundles.map((bundle) => (
          <BundleCard key={bundle.id} bundle={bundle} isLoggedIn={isLoggedIn} vehicleLabel={vehicleLabel} headingLevel="h3" />
        ))}
      </CardRow>
    </section>
  )
}

export function FitsYourVehicle({ products, vehicleLabel }: { products: ProductCardData[]; vehicleLabel: string }) {
  if (products.length === 0) return null
  return (
    <section aria-labelledby="fits-heading" className={sectionClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="fits-heading">Fits your {vehicleLabel}</h2>
        <Link href="/products?fit=1" className={seeAllClass}>
          See all parts that fit
        </Link>
      </div>
      <CardRow labelledBy="fits-heading" columns="md:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </CardRow>
    </section>
  )
}
