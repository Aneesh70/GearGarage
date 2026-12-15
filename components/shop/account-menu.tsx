"use client"

import Link from "next/link"
import { ChevronDown, CircleUser } from "lucide-react"

import { useLogout } from "@/components/shop/use-logout"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type AccountMenuProps = {
  name: string
  isAdmin: boolean
}

const itemClass = "min-h-11 px-2 text-sm"

export function AccountMenu({ name, isAdmin }: AccountMenuProps) {
  const logout = useLogout()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${name}`}
        className="hidden min-h-11 max-w-[11rem] items-center gap-2 rounded-md px-3 text-sm hover:bg-muted md:inline-flex"
      >
        <CircleUser className="size-5 shrink-0" aria-hidden="true" />
        <span className="truncate">{name}</span>
        <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
          <DropdownMenuItem className={itemClass} render={<Link href="/garage" />}>
            My Garage
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} render={<Link href="/orders" />}>
            Orders
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} render={<Link href="/wishlist" />}>
            Wishlist
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem className={itemClass} render={<Link href="/admin" />}>
              Admin
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={itemClass} onClick={logout}>
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
