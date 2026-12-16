import { HeroVehicleForm } from "@/components/shop/hero-vehicle-form"
import { CategoryLinks, FeaturedBundles, FitsYourVehicle } from "@/components/shop/home-sections"
import { getSessionUser } from "@/lib/auth/session"
import { listBundles, type BundleView } from "@/lib/bundles"
import { listProducts, type ProductCardData } from "@/lib/products"
import { vehicleLabel } from "@/lib/vehicle-label"
import { getActiveVehicle } from "@/lib/vehicles"
import { parseCatalogueQueryLenient } from "@/lib/validation/catalogue"

const FEATURED_BUNDLES = 3
const FITTING_PRODUCTS = 4

// A section that cannot load is left out; it never breaks the homepage.
async function orEmpty<T>(load: Promise<T[]>): Promise<T[]> {
  try {
    return await load
  } catch (error) {
    console.error("Homepage section failed:", error instanceof Error ? error.message : error)
    return []
  }
}

export default async function Home() {
  const [user, active] = await Promise.all([getSessionUser(), getActiveVehicle()])
  const [bundles, fitting]: [BundleView[], ProductCardData[]] = await Promise.all([
    orEmpty(listBundles(active?.id ?? null).then((all) => all.slice(0, FEATURED_BUNDLES))),
    active
      ? orEmpty(
          listProducts(parseCatalogueQueryLenient({ fit: "1" }), active.id).then((list) => list.items.slice(0, FITTING_PRODUCTS)),
        )
      : Promise.resolve([]),
  ])
  const activeLabel = active ? vehicleLabel(active) : null

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-12 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <div className="max-w-2xl space-y-4">
        <p className="text-sm font-medium text-primary">Car and bike accessories</p>
        <h1 className="text-[1.75rem] leading-9 font-bold tracking-tight md:text-[2.5rem] md:leading-[3rem]">
          Parts that fit your ride.
        </h1>
        <p className="text-lg text-muted-foreground">
          Tell us what you ride once, and every cover, mat, light and mount in the store is matched to it.
        </p>
      </div>

      <section
        id="what-do-you-ride"
        aria-labelledby="ride-heading"
        className="max-w-3xl scroll-mt-32 rounded-lg border border-border bg-surface p-4 sm:p-6"
      >
        <h2 id="ride-heading" className="mb-4">
          What do you ride?
        </h2>
        <HeroVehicleForm
          key={active?.id ?? "none"}
          isLoggedIn={user !== null}
          activeLabel={activeLabel}
        />
      </section>

      <CategoryLinks />
      <FeaturedBundles bundles={bundles} isLoggedIn={user !== null} vehicleLabel={activeLabel} />
      {activeLabel && <FitsYourVehicle products={fitting} vehicleLabel={activeLabel} />}
    </div>
  )
}
