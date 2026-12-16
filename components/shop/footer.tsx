import Link from "next/link"

import { Logo } from "@/components/shop/logo"

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="text-sm text-muted-foreground">Parts that fit your ride.</p>
        </div>
        <nav aria-label="Footer" className="flex gap-6 text-sm">
          <Link href="/products" className="inline-flex min-h-11 min-w-11 items-center text-muted-foreground hover:text-foreground">
            Shop
          </Link>
          <Link href="/bundles" className="inline-flex min-h-11 min-w-11 items-center text-muted-foreground hover:text-foreground">
            Bundles
          </Link>
          <span className="inline-flex min-h-11 items-center text-muted-foreground">About</span>
          <span className="inline-flex min-h-11 items-center text-muted-foreground">Contact</span>
        </nav>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto w-full max-w-[1280px] px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
          Demo store. No real payments are taken and no orders are shipped.
        </p>
      </div>
    </footer>
  )
}
