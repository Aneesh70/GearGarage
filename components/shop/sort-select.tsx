"use client"

import { useRouter, useSearchParams } from "next/navigation"

import { SORTS, SORT_LABELS, type CatalogueQuery } from "@/lib/validation/catalogue"

export function SortSelect({ value }: { value: CatalogueQuery["sort"] }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  function change(next: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (next === "newest") params.delete("sort")
    else params.set("sort", next)
    params.delete("page")
    const query = params.toString()
    router.push(query ? `/products?${query}` : "/products")
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor="sort" className="text-sm text-muted-foreground">
        Sort
      </label>
      <select
        id="sort"
        value={value}
        onChange={(event) => change(event.target.value)}
        className="h-11 min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      >
        {SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {SORT_LABELS[sort]}
          </option>
        ))}
      </select>
    </div>
  )
}
