import { Check } from "lucide-react"
import Image from "next/image"
import { isExternalImage } from "@/lib/image"
import Link from "next/link"
import type { ReactNode } from "react"

import { formatRupees } from "@/lib/format"
import type { ProductCardData } from "@/lib/products"
import { stockStatus } from "@/lib/stock"
import { CATEGORY_LABELS } from "@/lib/validation/catalogue"

type Props = {
  product: ProductCardData
  footer?: ReactNode
  // h2 where the card list sits directly under the page heading.
  headingLevel?: "h2" | "h3"
}

export function ProductCard({ product, footer, headingLevel: Heading = "h3" }: Props) {
  const category = CATEGORY_LABELS[product.category]
  const stock = stockStatus(product.stock)

  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface">
      <Link
        href={`/products/${product.id}`}
        className="flex flex-1 flex-col outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="relative aspect-[4/3] bg-surface-raised">
          <Image
            src={product.imageUrl}
            unoptimized={isExternalImage(product.imageUrl)}
            alt={`${product.name} (${category})`}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover"
          />
          {stock === "out" ? (
            <span className="absolute top-2 left-2 rounded-md bg-background/90 px-2 py-1 text-xs font-medium">
              Out of stock
            </span>
          ) : stock === "low" ? (
            <span className="absolute top-2 left-2 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-warning">
              Only {product.stock} left
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3">
          {product.fit === "fits" && (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
              <Check className="size-3.5" aria-hidden="true" />
              Fits your vehicle
            </span>
          )}
          <Heading className="line-clamp-2 text-sm font-medium">{product.name}</Heading>
          <p className="text-xs text-muted-foreground">{category}</p>
          <p className="tabular mt-auto pt-1 text-base font-semibold">{formatRupees(product.price)}</p>
        </div>
      </Link>
      {footer}
    </li>
  )
}
