import { HeroVehicleForm } from "@/components/shop/hero-vehicle-form"
import { getSessionUser } from "@/lib/auth/session"
import { vehicleLabel } from "@/lib/vehicle-label"
import { getActiveVehicle } from "@/lib/vehicles"

export default async function Home() {
  const [user, active] = await Promise.all([getSessionUser(), getActiveVehicle()])

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center gap-8 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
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
          activeLabel={active ? vehicleLabel(active) : null}
        />
      </section>
    </div>
  )
}
