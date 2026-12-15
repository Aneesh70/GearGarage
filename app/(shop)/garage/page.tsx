import type { Metadata } from "next"

import { GarageAddForm } from "@/components/shop/garage-add-form"
import { GarageList } from "@/components/shop/garage-list"
import { requireUser } from "@/lib/auth/guards"
import { getGarage } from "@/lib/vehicles"

export const metadata: Metadata = { title: "My Garage" }

export default async function GaragePage() {
  const user = await requireUser("/garage")
  const vehicles = await getGarage(user.id)

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-semibold">My Garage</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_28rem]">
        <section aria-labelledby="your-vehicles">
          <h2 id="your-vehicles" className="mb-4">
            Your vehicles
          </h2>
          <GarageList vehicles={vehicles} />
        </section>
        <section
          id="add-vehicle"
          aria-labelledby="add-vehicle-heading"
          className="h-fit scroll-mt-32 rounded-lg border border-border bg-surface p-4 sm:p-6"
        >
          <h2 id="add-vehicle-heading" className="mb-4">
            Add a vehicle
          </h2>
          <GarageAddForm />
        </section>
      </div>
    </div>
  )
}
