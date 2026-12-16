"use client"

import { Bike, Car, ChevronDown } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { vehicleLabel, vehicleShortLabel, type VehicleSummary } from "@/lib/vehicle-label"
import type { GarageEntry } from "@/lib/vehicles"

type VehicleChipProps = {
  // The active vehicle (a logged-in user's garage choice, or a visitor's cookie).
  active: VehicleSummary | null
  // null for a visitor; the user's garage when logged in.
  garage: GarageEntry[] | null
}

const chipClass =
  "inline-flex min-h-11 max-w-[11rem] items-center gap-2 rounded-full border border-input px-3 text-sm hover:bg-muted"
const itemClass = "min-h-11 px-2 text-sm"

export function VehicleChip({ active, garage }: VehicleChipProps) {
  const router = useRouter()
  const [switching, setSwitching] = useState(false)
  const Icon = active?.type === "bike" ? Bike : Car

  // Visitors (and users with an empty garage) go to the place where a vehicle is chosen.
  if (!garage || garage.length === 0) {
    return (
      <Link href={garage ? "/garage" : "/#what-do-you-ride"} className={chipClass}>
        <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate">{active ? vehicleShortLabel(active) : "Add your vehicle"}</span>
      </Link>
    )
  }

  async function switchTo(value: string) {
    if (switching || Number(value) === active?.id) return
    setSwitching(true)
    try {
      const response = await fetch(`/api/garage/${value}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      })
      if (!response.ok) throw new Error("switch failed")
      const chosen = garage?.find((vehicle) => String(vehicle.id) === value)
      if (chosen) toast.success(`Showing parts for ${vehicleLabel(chosen)}`)
      router.refresh()
    } catch {
      toast.error("Could not switch vehicle. Please try again.")
    } finally {
      setSwitching(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={active ? `Active vehicle: ${vehicleLabel(active)}. Open garage menu` : "Open garage menu"}
        className={chipClass}
      >
        <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate">{active ? vehicleShortLabel(active) : "Choose vehicle"}</span>
        <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuRadioGroup value={active ? String(active.id) : ""} onValueChange={switchTo}>
          <DropdownMenuLabel>Your garage</DropdownMenuLabel>
          {garage.map((vehicle) => (
            <DropdownMenuRadioItem key={vehicle.id} value={String(vehicle.id)} closeOnClick className="min-h-11 text-sm">
              {vehicle.type === "bike" ? (
                <Bike className="size-4 text-muted-foreground" aria-hidden="true" />
              ) : (
                <Car className="size-4 text-muted-foreground" aria-hidden="true" />
              )}
              <span className="truncate">
                <span className="sr-only">{vehicle.type === "bike" ? "Bike: " : "Car: "}</span>
                {vehicleLabel(vehicle)}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={itemClass} render={<Link href="/garage#add-vehicle" />}>
          Add a vehicle
        </DropdownMenuItem>
        <DropdownMenuItem className={itemClass} render={<Link href="/garage" />}>
          Manage garage
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
