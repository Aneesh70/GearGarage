import { AlertTriangle, Check } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { AddBundleButton } from "@/components/shop/add-bundle-button"
import type { BundleView } from "@/lib/bundles"
import { formatRupees } from "@/lib/format"
import { isExternalImage } from "@/lib/image"
import { CATEGORY_LABELS } from "@/lib/validation/catalogue"

// `headingLevel` is h3 where the card sits under a section heading (the homepage).
type Props = { bundle: BundleView; isLoggedIn: boolean; vehicleLabel: string | null; headingLevel?: "h2" | "h3" }

export function BundleCard({ bundle, isLoggedIn, vehicleLabel, headingLevel: Heading = "h2" }: Props) {
  const headingId = `bundle-${bundle.id}`
  return (
    <li className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading id={headingId} className="text-lg">
          {bundle.name}
        </Heading>
        {bundle.fit === "fits" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
            <Check className="size-3.5" aria-hidden="true" />
            Fits your vehicle
          </span>
        )}
        {bundle.fit === "no-fit" && vehicleLabel && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-warning">
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            Not every item fits your {vehicleLabel}
          </span>
        )}
      </div>

      <ul className="grid gap-3 sm:grid-cols-3" aria-label={`Items in ${bundle.name}`}>
        {bundle.items.map((item) => (
          <li key={item.productId} className="flex items-center gap-3 sm:flex-col sm:items-start">
            <Link
              href={`/products/${item.productId}`}
              className="relative block size-16 shrink-0 overflow-hidden rounded-md bg-surface-raised sm:aspect-[4/3] sm:h-auto sm:min-h-11 sm:w-full"
            >
              <Image
                src={item.imageUrl}
                unoptimized={isExternalImage(item.imageUrl)}
                alt={`${item.name} (${CATEGORY_LABELS[item.category]})`}
                fill
                sizes="(min-width: 640px) 25vw, 64px"
                className="object-cover"
              />
            </Link>
            <div className="min-w-0 text-sm">
              <Link href={`/products/${item.productId}`} className="flex min-h-11 items-center font-medium hover:underline">
                <span className="line-clamp-2">{item.name}</span>
              </Link>
              <p className="tabular text-muted-foreground">
                {item.quantity > 1 ? `${item.quantity} x ` : ""}
                {formatRupees(item.price)}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="tabular flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-2xl font-semibold">{formatRupees(bundle.price)}</span>
          <span className="text-muted-foreground line-through">
            <span className="sr-only">Separately </span>
            {formatRupees(bundle.itemTotal)}
          </span>
          <span className="font-medium text-success">You save {formatRupees(bundle.saving)}</span>
        </p>
        <div className="flex w-full flex-col gap-1 sm:w-auto sm:items-end">
          <AddBundleButton bundleId={bundle.id} name={bundle.name} isLoggedIn={isLoggedIn} available={bundle.available} />
          {!bundle.available && <p className="text-sm text-muted-foreground">An item is out of stock right now.</p>}
        </div>
      </div>
    </li>
  )
}
