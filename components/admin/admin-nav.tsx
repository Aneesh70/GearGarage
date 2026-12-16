"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

// Only the sections that exist so far (coupons come in a later step).
const LINKS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/vehicles", label: "Vehicles" },
  { href: "/admin/bundles", label: "Bundles" },
  { href: "/admin/orders", label: "Orders" },
]

// A sidebar from 768 px; a horizontally scrolling tab bar below that.
export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Admin" className="mb-6 md:mb-0">
      <ul className="flex gap-1 overflow-x-auto border-b border-border pb-1 md:flex-col md:overflow-visible md:border-b-0 md:pb-0">
        {LINKS.map((link) => {
          const current = pathname === link.href || pathname.startsWith(`${link.href}/`)
          return (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-surface-raised",
                  current ? "bg-surface-raised text-primary" : "text-muted-foreground",
                )}
              >
                {link.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
