// Placeholder landing page for the skeleton deployment. The real vehicle-first hero
// ("What do you ride?") is built in step 2.3.
export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center gap-8 px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-4">
        <p className="text-sm font-medium text-primary">Car and bike accessories</p>
        <h1 className="text-[1.75rem] leading-9 font-bold tracking-tight md:text-[2.5rem] md:leading-[3rem]">
          Parts that fit your ride.
        </h1>
        <p className="text-lg text-muted-foreground">
          Save your vehicle once and every cover, mat, light and mount in the store is matched to
          it. The store is being built; check back soon.
        </p>
      </div>

      <div
        role="group"
        aria-labelledby="ride-heading"
        className="max-w-2xl rounded-lg border border-border bg-surface p-4 sm:p-6"
      >
        <h2 id="ride-heading" className="mb-4">
          What do you ride?
        </h2>
        <p className="text-sm text-muted-foreground">
          The vehicle chooser (type, brand, model and year) arrives in a later step.
        </p>
      </div>
    </div>
  )
}
