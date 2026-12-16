import { AlertTriangle, Check } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { isExternalImage } from "@/lib/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache, Suspense } from "react"

import { AddToCart } from "@/components/shop/add-to-cart"
import { RowsSkeleton } from "@/components/shop/skeletons"
import { FitChecker } from "@/components/shop/fit-checker"
import { ReviewsSection } from "@/components/shop/reviews-section"
import { StarRating } from "@/components/shop/star-rating"
import { getSessionUser } from "@/lib/auth/session"
import { formatRupees } from "@/lib/format"
import { getProduct } from "@/lib/products"
import { getReviewData } from "@/lib/reviews"
import { hasRequestedNotify } from "@/lib/notify"
import { stockStatus } from "@/lib/stock"
import { NotifyMe } from "@/components/shop/notify-me"
import { WishlistButton } from "@/components/shop/wishlist-button"
import { isWishlisted } from "@/lib/wishlist"
import { vehicleLabel } from "@/lib/vehicle-label"
import { getActiveVehicle } from "@/lib/vehicles"
import { CATEGORY_LABELS } from "@/lib/validation/catalogue"
import { positiveIdSchema } from "@/lib/validation/garage"

// The page and generateMetadata both need the product; cache() makes that one query per request.
const load = cache(async (rawId: string) => {
  const id = positiveIdSchema.safeParse(rawId)
  if (!id.success) return null
  const vehicle = await getActiveVehicle()
  const product = await getProduct(id.data, vehicle?.id ?? null)
  return product ? { product, vehicle } : null
})

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const found = await load((await params).id)
  return { title: found ? found.product.name : "Product not found" }
}

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const found = await load((await params).id)
  if (!found) notFound()

  const { product, vehicle } = found
  const user = await getSessionUser()
  const category = CATEGORY_LABELS[product.category]
  const stock = stockStatus(product.stock)
  const alreadyRequested = stock === "out" && user !== null && (await hasRequestedNotify(user.id, product.id))
  const wishlisted = user !== null && (await isWishlisted(user.id, product.id))
  // Not awaited: the page above decides the 404 and shows at once; reviews arrive behind a skeleton.
  const reviews = getReviewData(product.id, user?.id ?? null)

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-x-2">
          <li>
            <Link href="/" className="inline-flex min-h-11 min-w-11 items-center hover:text-foreground">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/products?category=${product.category}`} className="inline-flex min-h-11 min-w-11 items-center hover:text-foreground">
              {category}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface-raised">
          <Image
            src={product.imageUrl}
            unoptimized={isExternalImage(product.imageUrl)}
            alt={`${product.name} (${category})`}
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-2xl font-semibold md:text-[2rem] md:leading-10">{product.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{category}</p>
            <Suspense fallback={null}>
              <AverageRating reviews={reviews} />
            </Suspense>
          </div>

          <p className="tabular text-2xl font-semibold">{formatRupees(product.price)}</p>

          {product.fit === "fits" && (
            <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-sm font-medium text-success">
              <Check className="size-4" aria-hidden="true" />
              Fits your vehicle
            </p>
          )}
          {product.fit === "no-fit" && vehicle && (
            <div role="note" className="flex gap-3 rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              <p>
                <strong>This part does not fit your {vehicleLabel(vehicle)}.</strong> See compatible vehicles below.
              </p>
            </div>
          )}
          {product.fit === "unknown" && (
            <Link
              href="/#what-do-you-ride"
              className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline"
            >
              Add your vehicle to see parts that fit.
            </Link>
          )}

          <FitChecker productId={product.id} vehicle={vehicle ? { id: vehicle.id, label: vehicleLabel(vehicle) } : null} />

          <p
            className={
              stock === "out" ? "font-medium text-destructive" : stock === "low" ? "font-medium text-warning" : "text-success"
            }
          >
            {stock === "out" ? "Out of stock" : stock === "low" ? `Only ${product.stock} left` : "In stock"}
          </p>

          <AddToCart productId={product.id} stock={product.stock} price={product.price} isLoggedIn={user !== null} />
          {stock === "out" && (
            <NotifyMe productId={product.id} isLoggedIn={user !== null} alreadyRequested={alreadyRequested} />
          )}
          <WishlistButton productId={product.id} isLoggedIn={user !== null} initiallySaved={wishlisted} />
        </div>
      </div>

      <section aria-labelledby="description-heading" className="mt-10 max-w-3xl">
        <h2 id="description-heading" className="mb-2">
          Description
        </h2>
        <p className="text-muted-foreground">{product.description}</p>
      </section>

      <section aria-labelledby="compatible-heading" className="mt-10">
        <h2 id="compatible-heading" className="mb-3">
          Compatible vehicles
        </h2>
        {product.isUniversal ? (
          <p className="text-muted-foreground">Universal fit: works with any vehicle.</p>
        ) : (
          <div
            role="group"
            aria-label="Vehicles this part fits"
            tabIndex={0}
            className="overflow-x-auto rounded-lg border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="bg-surface text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Type</th>
                  <th scope="col" className="px-3 py-2 font-medium">Brand</th>
                  <th scope="col" className="px-3 py-2 font-medium">Model</th>
                  <th scope="col" className="px-3 py-2 font-medium">Year</th>
                </tr>
              </thead>
              <tbody>
                {product.compatibleVehicles.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-3 py-2 capitalize">{row.type}</td>
                    <td className="px-3 py-2">{row.brand}</td>
                    <td className="px-3 py-2">{row.model}</td>
                    <td className="tabular px-3 py-2">
                      {row.year}
                      {vehicle?.id === row.id && (
                        <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                          Your vehicle
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Suspense fallback={<RowsSkeleton label="reviews" rows={3} className="mt-10" />}>
        <Reviews productId={product.id} productName={product.name} reviews={reviews} />
      </Suspense>
    </div>
  )
}

type Reviewed = { reviews: ReturnType<typeof getReviewData> }

async function AverageRating({ reviews }: Reviewed) {
  const { average, count } = await reviews
  if (average === null) return null
  return (
    <a href="#reviews" className="mt-2 inline-flex min-h-11 items-center">
      <StarRating value={average} label={`${average} (${count} ${count === 1 ? "review" : "reviews"})`} />
    </a>
  )
}

async function Reviews({ productId, productName, reviews }: Reviewed & { productId: number; productName: string }) {
  return <ReviewsSection productId={productId} productName={productName} data={await reviews} />
}
