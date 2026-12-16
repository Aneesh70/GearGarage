import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"

import { ProductCard } from "@/components/shop/product-card"
import { WishlistRemove } from "@/components/shop/wishlist-remove"
import { buttonVariants } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/guards"
import { cn } from "@/lib/utils"
import { getActiveVehicle } from "@/lib/vehicles"
import { listWishlist } from "@/lib/wishlist"
import { CardsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Wishlist" }

export default async function WishlistPage() {
  const user = await requireUser("/wishlist")
  return (
    <Suspense fallback={<CardsSkeleton label="your wishlist" className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8" />}>
      <Content userId={user.id} />
    </Suspense>
  )
}

async function Content({ userId }: { userId: number }) {
  const vehicle = await getActiveVehicle()
  const entries = await listWishlist(userId, vehicle?.id ?? null)

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Wishlist</h1>
      {entries.length === 0 ? (
        <>
          <p className="text-muted-foreground">Your wishlist is empty. Use &quot;Add to wishlist&quot; on a product page.</p>
          <Link href="/products" className={cn(buttonVariants(), "h-11")}>
            Browse parts
          </Link>
        </>
      ) : (
        <ul className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {entries.map((entry) =>
            entry.isActive ? (
              <ProductCard key={entry.id} product={entry} headingLevel="h2" footer={<WishlistRemove productId={entry.id} name={entry.name} />} />
            ) : (
              <li key={entry.id} className="flex flex-col justify-between rounded-lg border border-border bg-surface">
                <div className="p-3">
                  <h2 className="line-clamp-2 text-sm font-medium">{entry.name}</h2>
                  <p className="text-sm text-muted-foreground">No longer available</p>
                </div>
                <WishlistRemove productId={entry.id} name={entry.name} />
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}
