import Link from "next/link"
import { unstable_rethrow } from "next/navigation"
import { Search, ShoppingCart } from "lucide-react"

import { AccountMenu } from "@/components/shop/account-menu"
import { Logo } from "@/components/shop/logo"
import { MobileNav } from "@/components/shop/mobile-nav"
import { VehicleChip } from "@/components/shop/vehicle-chip"
import { buttonVariants } from "@/components/ui/button"
import { getSessionUser } from "@/lib/auth/session"
import { getCartCount } from "@/lib/cart"
import { getActiveVehicle, getGarage } from "@/lib/vehicles"
import { cn } from "@/lib/utils"

// If the database cannot be reached the header is drawn as for a new visitor, so the page's own
// error screen (with "Try again") still appears inside the layout instead of the bare fallback.
async function loadHeader() {
  try {
    const user = await getSessionUser()
    const [garage, active, cartCount] = await Promise.all([
      user ? getGarage(user.id) : null,
      getActiveVehicle(),
      user ? getCartCount(user.id) : 0,
    ])
    return { user, garage, active, cartCount }
  } catch (error) {
    unstable_rethrow(error) // Next's own signals (for example "this page reads cookies") must pass.
    console.error("Header data failed:", error instanceof Error ? error.message : error)
    return { user: null, garage: null, active: null, cartCount: 0 }
  }
}

// The account area and the vehicle chip read the session and the garage (steps 2.2 and 2.3).
// The cart count comes from the database (step 2.6).
export async function Header() {
  const { user, garage, active, cartCount } = await loadHeader()

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <MobileNav user={user ? { name: user.name, isAdmin: user.role === "admin" } : null} />
        <Logo />

        <form
          action="/products"
          role="search"
          aria-label="Site"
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
            href="/products"
            className="hidden min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground hover:text-foreground md:inline-flex"
          >
            Products
          </Link>
          <Link
            href="/bundles"
            className="hidden min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground hover:text-foreground md:inline-flex"
          >
            Bundles
          </Link>

          <VehicleChip active={active} garage={garage} />

          <Link
            href="/cart"
            aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
            className="relative inline-flex size-11 items-center justify-center rounded-md hover:bg-muted"
          >
            <ShoppingCart className="size-5" aria-hidden="true" />
            {cartCount > 0 && (
              <span className="tabular absolute top-1 right-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[0.6875rem] leading-4 font-semibold text-primary-foreground">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <AccountMenu name={user.name} isAdmin={user.role === "admin"} />
          ) : (
            <div className="hidden items-center gap-1 md:flex">
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "ghost" }), "h-11 min-w-11 px-3")}
              >
                Log in
              </Link>
              <Link href="/signup" className={cn(buttonVariants(), "h-11 px-4")}>
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
