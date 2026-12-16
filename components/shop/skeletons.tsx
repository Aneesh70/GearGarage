import { Loader2 } from "lucide-react"

// Loading shapes (design 03, section 13). They are used as <Suspense> fallbacks inside a page, after
// its access and "does it exist" checks, so a 403, 404 or redirect keeps its real status code.
// A loading.tsx file would wrap those checks too and turn them into 200.

// The turning icon beside a busy button's text.
export function Spinner() {
  return <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
}

const bar = "animate-pulse rounded bg-surface-raised"

function Loading({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div aria-busy="true" className={className}>
      <p className="sr-only" role="status">
        Loading {label}
      </p>
      {children}
    </div>
  )
}

// A heading bar and rows: order list, admin tables and reviews.
export function RowsSkeleton({ label, rows = 6, className }: { label: string; rows?: number; className?: string }) {
  return (
    <Loading label={label} className={className}>
      <div className={`mb-6 h-8 w-40 ${bar}`} />
      <div className="flex flex-col gap-3">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="rounded-lg border border-border bg-surface p-4">
            <div className={`h-4 w-2/3 ${bar}`} />
            <div className={`mt-2 h-3 w-1/3 ${bar}`} />
          </div>
        ))}
      </div>
    </Loading>
  )
}

// A heading bar and product-like cards: bundles and wishlist (the catalogue has its own loading.tsx).
export function CardsSkeleton({ label, cards = 4, className }: { label: string; cards?: number; className?: string }) {
  return (
    <Loading label={label} className={className}>
      <div className={`mb-6 h-8 w-40 ${bar}`} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="aspect-[4/3] animate-pulse bg-surface-raised" />
            <div className="space-y-2 p-3">
              <div className={`h-4 w-3/4 ${bar}`} />
              <div className={`h-5 w-1/4 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  )
}
