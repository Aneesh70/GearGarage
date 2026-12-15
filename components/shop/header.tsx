import Link from "next/link"
import { Car, Search, ShoppingCart } from "lucide-react"

import { Logo } from "@/components/shop/logo"
import { MobileNav } from "@/components/shop/mobile-nav"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Placeholder header (step 1.2). Later steps replace the vehicle chip, cart count and
// account links with real data from the session and the database.
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <MobileNav />
        <Logo />

        <form
          action="/products"
          role="search"
          className="order-last flex w-full items-center md:order-none md:ml-4 md:max-w-md md:flex-1"
        >
          <label htmlFor="site-search" className="sr-only">
            Search parts
          </label>
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder="Search parts..."
              className="h-11 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm placeholder:text-muted-foreground"
            />
          </div>
        </form>

        <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link
            href="/bundles"
            className="hidden min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground hover:text-foreground md:inline-flex"
          >
            Bundles
          </Link>

          <Link
            href="/garage"
            className="inline-flex min-h-11 max-w-[9.5rem] items-center gap-2 rounded-full border border-input px-3 text-sm hover:bg-muted"
          >
            <Car className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">Add your vehicle</span>
          </Link>

          <Link
            href="/cart"
            aria-label="Cart, 0 items"
            className="relative inline-flex size-11 items-center justify-center rounded-md hover:bg-muted"
          >
            <ShoppingCart className="size-5" aria-hidden="true" />
            <span className="tabular absolute top-1 right-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[0.6875rem] leading-4 font-semibold text-primary-foreground">
              0
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "ghost" }), "h-11 px-3")}
            >
              Log in
            </Link>
            <Link href="/signup" className={cn(buttonVariants(), "h-11 px-4")}>
              Sign up
            </Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
