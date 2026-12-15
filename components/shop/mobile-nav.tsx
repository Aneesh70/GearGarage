"use client"

import Link from "next/link"
import { useState } from "react"
import { Menu } from "lucide-react"

import { useLogout } from "@/components/shop/use-logout"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

type MobileNavProps = {
  user: { name: string; isAdmin: boolean } | null
}

// Same items as the desktop header and account menu (docs/design/02, section 6).
function menuLinks(user: MobileNavProps["user"]) {
  if (!user) {
    return [
      { href: "/products", label: "Products" },
      { href: "/bundles", label: "Bundles" },
      { href: "/login", label: "Log in" },
      { href: "/signup", label: "Sign up" },
    ]
  }
  return [
    { href: "/products", label: "Products" },
      { href: "/bundles", label: "Bundles" },
    { href: "/garage", label: "My Garage" },
    { href: "/orders", label: "Orders" },
    { href: "/wishlist", label: "Wishlist" },
    ...(user.isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ]
}

export function MobileNav({ user }: MobileNavProps) {
  const [open, setOpen] = useState(false)
  const logout = useLogout()
  const links = menuLinks(user)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label="Open menu" />
        }
      >
        <Menu className="size-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>{user ? user.name : "Menu"}</SheetTitle>
          <SheetDescription className="sr-only">Main navigation</SheetDescription>
        </SheetHeader>
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-md px-2 text-base hover:bg-muted"
            >
              {link.label}
            </Link>
          ))}
          {user && (
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                void logout()
              }}
              className="flex min-h-11 items-center rounded-md px-2 text-left text-base hover:bg-muted"
            >
              Log out
            </button>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
