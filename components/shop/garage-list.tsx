"use client"

import { Bike, Car, Check } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { vehicleLabel } from "@/lib/vehicle-label"
import type { GarageEntry } from "@/lib/vehicles"

export function GarageList({ vehicles }: { vehicles: GarageEntry[] }) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<number | null>(null)

  async function run(vehicle: GarageEntry, action: "activate" | "remove") {
    setBusyId(vehicle.id)
    try {
      const response = await fetch(`/api/garage/${vehicle.id}`, {
        method: action === "activate" ? "PATCH" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "activate" ? { isActive: true } : {}),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        toast.error(body?.error?.message ?? "Something went wrong. Please try again.")
        return
      }
      toast.success(
        action === "activate" ? `${vehicleLabel(vehicle)} is now active` : `${vehicleLabel(vehicle)} removed`,
      )
      router.refresh()
    } catch {
      toast.error("Could not reach the server. Check your connection and try again.")
    } finally {
      setBusyId(null)
    }
  }

  if (vehicles.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface p-4 text-muted-foreground">
        Add your vehicle to see parts that fit.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-3">
      {vehicles.map((vehicle) => {
        const Icon = vehicle.type === "car" ? Car : Bike
        const busy = busyId === vehicle.id
        return (
          <li
            key={vehicle.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-border bg-surface p-4"
          >
            <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{vehicleLabel(vehicle)}</p>
              <p className="text-sm text-muted-foreground">{vehicle.type === "car" ? "Car" : "Bike"}</p>
            </div>
            {vehicle.isActive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-sm font-medium text-primary">
                <Check className="size-4" aria-hidden="true" />
                Active
              </span>
            )}
            <div className="flex gap-2">
              {!vehicle.isActive && (
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  disabled={busy}
                  onClick={() => run(vehicle, "activate")}
                  aria-label={`Make ${vehicleLabel(vehicle)} active`}
                >
                  Make active
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                className="h-11"
                disabled={busy}
                onClick={() => run(vehicle, "remove")}
                aria-label={`Remove ${vehicleLabel(vehicle)}`}
              >
                Remove
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
