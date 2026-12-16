import type { Metadata } from "next"

import { Suspense } from "react"
import { BundleCard } from "@/components/shop/bundle-card"
import { getSessionUser } from "@/lib/auth/session"
import { listBundles } from "@/lib/bundles"
import { vehicleLabel } from "@/lib/vehicle-label"
import { getActiveVehicle } from "@/lib/vehicles"
import { CardsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Bundles" }

export default function BundlesPage() {
  return (
    <Suspense fallback={<CardsSkeleton label="bundles" className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8" />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const vehicle = await getActiveVehicle()
  const [bundles, user] = await Promise.all([listBundles(vehicle?.id ?? null), getSessionUser()])
  const label = vehicle ? vehicleLabel(vehicle) : null

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Bundles</h1>
      <p className="mb-6 mt-1 text-muted-foreground">Buy a set of parts together for less than buying them one by one.</p>

      {bundles.length === 0 ? (
        <p className="text-muted-foreground">No bundles right now. Check back soon.</p>
      ) : (
        <ul className="flex max-w-4xl flex-col gap-6">
          {bundles.map((bundle) => (
            <BundleCard key={bundle.id} bundle={bundle} isLoggedIn={user !== null} vehicleLabel={label} />
          ))}
        </ul>
      )}
    </div>
  )
}
