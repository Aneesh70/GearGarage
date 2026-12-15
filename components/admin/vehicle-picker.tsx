"use client"

import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"

export type PickerVehicle = { id: number; type: "car" | "bike"; brand: string; model: string; year: number }

type Props = {
  vehicles: PickerVehicle[]
  selected: number[]
  onChange: (ids: number[]) => void
  disabled: boolean
  describedBy?: string
}

// Multi-select for "fits these vehicles": search box, years grouped under their model, and a
// "select all years" helper so each year does not need ticking one by one.
export function VehiclePicker({ vehicles, selected, onChange, disabled, describedBy }: Props) {
  const [search, setSearch] = useState("")

  const groups = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const map = new Map<string, { label: string; vehicles: PickerVehicle[] }>()
    for (const vehicle of vehicles) {
      const label = `${vehicle.type === "car" ? "Car" : "Bike"} · ${vehicle.brand} ${vehicle.model}`
      if (needle && !`${label} ${vehicle.year}`.toLowerCase().includes(needle)) continue
      const key = `${vehicle.type}|${vehicle.brand}|${vehicle.model}`
      const group = map.get(key) ?? { label, vehicles: [] }
      group.vehicles.push(vehicle)
      map.set(key, group)
    }
    return [...map.entries()]
  }, [vehicles, search])

  const chosen = new Set(selected)

  function toggle(id: number) {
    onChange(chosen.has(id) ? selected.filter((value) => value !== id) : [...selected, id])
  }

  function setGroup(ids: number[], on: boolean) {
    const rest = selected.filter((id) => !ids.includes(id))
    onChange(on ? [...rest, ...ids] : rest)
  }

  return (
    <div className="flex flex-col gap-3" aria-describedby={describedBy}>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="vehicle-search" className="sr-only">
          Search vehicles
        </label>
        <input
          id="vehicle-search"
          type="search"
          value={search}
          disabled={disabled}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search vehicles"
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {disabled ? "Universal: fits every vehicle" : `${selected.length} selected`}
        </p>
      </div>

      <div className="max-h-96 overflow-y-auto rounded-lg border border-border p-3">
        {groups.length === 0 && <p className="text-sm text-muted-foreground">No vehicles match.</p>}
        {groups.map(([key, group]) => {
          const ids = group.vehicles.map((vehicle) => vehicle.id)
          const all = ids.every((id) => chosen.has(id))
          return (
            <div key={key} role="group" aria-labelledby={`group-${key}`} className="mb-4 last:mb-0">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <p id={`group-${key}`} className="text-sm font-medium">
                  {group.label}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  disabled={disabled}
                  onClick={() => setGroup(ids, !all)}
                  aria-label={`${all ? "Clear" : "Select"} all years of ${group.label}`}
                >
                  {all ? "Clear all years" : "Select all years"}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {group.vehicles.map((vehicle) => (
                  <label
                    key={vehicle.id}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:disabled]:opacity-50"
                  >
                    <input
                      type="checkbox"
                      checked={chosen.has(vehicle.id)}
                      disabled={disabled}
                      onChange={() => toggle(vehicle.id)}
                      className="size-4 accent-[var(--primary)]"
                    />
                    {vehicle.year}
                  </label>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
