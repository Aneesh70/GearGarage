import Link from "next/link"

import { cn } from "@/lib/utils"

type PaginationProps = {
  page: number
  pageCount: number
  // Builds the URL for a page, keeping every other filter.
  hrefFor: (page: number) => string
}

const linkClass =
  "inline-flex size-11 items-center justify-center rounded-md border border-border text-sm hover:bg-muted"

export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1)

  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} rel="prev" className={cn(linkClass, "w-auto px-3")}>
          Previous
        </Link>
      )}
      {pages.map((number) => (
        <Link
          key={number}
          href={hrefFor(number)}
          aria-label={`Page ${number}`}
          aria-current={number === page ? "page" : undefined}
          className={cn(linkClass, number === page && "border-primary bg-primary/10 font-semibold")}
        >
          {number}
        </Link>
      ))}
      {page < pageCount && (
        <Link href={hrefFor(page + 1)} rel="next" className={cn(linkClass, "w-auto px-3")}>
          Next
        </Link>
      )}
    </nav>
  )
}
