const SKELETON_COUNT = 8

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8" aria-busy="true">
      <p className="sr-only" role="status">
        Loading products
      </p>
      <div className="mb-6 h-8 w-40 animate-pulse rounded bg-surface-raised" />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <li key={index} className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="aspect-[4/3] animate-pulse bg-surface-raised" />
            <div className="space-y-2 p-3">
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface-raised" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-surface-raised" />
              <div className="h-5 w-1/4 animate-pulse rounded bg-surface-raised" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
