import { Check } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { CatalogueQuery } from "@/lib/validation/catalogue"
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/validation/catalogue"

type CatalogueFiltersProps = {
  query: CatalogueQuery
  hasVehicle: boolean
  // Keeps element ids unique when the same form is rendered in the sidebar and in the sheet.
  idPrefix: string
}

// A plain GET form: applying it rebuilds the URL, so filters survive reload, back and sharing.
// The page number is not sent, so every new filter starts at page 1.
export function CatalogueFilters({ query, hasVehicle, idPrefix }: CatalogueFiltersProps) {
  const id = (name: string) => `${idPrefix}-${name}`

  return (
    <form action="/products" method="get" className="flex flex-col gap-5">
      {query.q && <input type="hidden" name="q" value={query.q} />}
      {query.sort !== "newest" && <input type="hidden" name="sort" value={query.sort} />}

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-medium">Category</legend>
        {[{ value: "", label: "All" }, ...CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }))].map(
          (option) => (
            <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="category"
                value={option.value}
                defaultChecked={(query.category ?? "") === option.value}
                className="size-4 accent-primary"
              />
              {option.label}
            </label>
          ),
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Price (Rs)</legend>
        <div className="flex gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Label htmlFor={id("min")}>Min</Label>
            <Input id={id("min")} name="min" type="number" inputMode="numeric" min={0} defaultValue={query.min} className="h-11" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Label htmlFor={id("max")}>Max</Label>
            <Input id={id("max")} name="max" type="number" inputMode="numeric" min={0} defaultValue={query.max} className="h-11" />
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col gap-1">
        <label
          className={`flex min-h-11 items-center gap-2 text-sm ${hasVehicle ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
        >
          <input
            type="checkbox"
            name="fit"
            value="1"
            defaultChecked={query.fit === "1" && hasVehicle}
            disabled={!hasVehicle}
            aria-describedby={hasVehicle ? undefined : id("fit-hint")}
            className="size-4 accent-primary"
          />
          Fits my vehicle only
        </label>
        {!hasVehicle && (
          <p id={id("fit-hint")} className="text-xs text-muted-foreground">
            Add your vehicle to use this filter.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Button type="submit" className="h-11">
          <Check className="size-4" aria-hidden="true" />
          Apply filters
        </Button>
        <Link
          href="/products"
          className="inline-flex min-h-11 items-center justify-center rounded-lg text-sm text-muted-foreground hover:text-foreground"
        >
          Clear filters
        </Link>
      </div>
    </form>
  )
}
