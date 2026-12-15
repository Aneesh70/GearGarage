import Link from "next/link"
import type { LucideIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type StatusPageProps = {
  icon: LucideIcon
  title: string
  message: string
  // Extra action rendered before the "Back to home" link (for example a Try again button).
  action?: React.ReactNode
}

// Shared layout for the 404, 403 and error screens (wireframes section 13).
export function StatusPage({ icon: Icon, title, message, action }: StatusPageProps) {
  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-surface-raised text-primary">
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h1>{title}</h1>
      <p className="text-muted-foreground">{message}</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        {action}
        <Link
          href="/"
          className={cn(buttonVariants({ variant: action ? "outline" : "default" }), "h-11 px-4")}
        >
          Back to home
        </Link>
      </div>
    </section>
  )
}
