import Link from "next/link"

import { cn } from "@/lib/utils"

// Gear outline whose lower half is three horizontal slats (a garage door).
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-7 text-primary", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 3.5l2.2 1.1.9 2.6 2.7.8 2.4-1.5 2.2 2.2-1.5 2.4.8 2.7 2.6.9 1.1 2.2" />
      <path d="M16 3.5l-2.2 1.1-.9 2.6-2.7.8-2.4-1.5-2.2 2.2 1.5 2.4-.8 2.7-2.6.9L3.5 16" />
      <path d="M5 16v10h22V16" />
      <path d="M9 20h14M9 23h14M9 26h14" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="GearGarage home"
      className={cn("inline-flex min-h-11 items-center gap-2 rounded-md", className)}
    >
      <LogoMark />
      <span className="text-lg font-semibold tracking-tight text-foreground">
        Gear<span className="text-primary">Garage</span>
      </span>
    </Link>
  )
}
