"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { VehicleChooser, type ChosenVehicle } from "@/components/shop/vehicle-chooser"
import { Button } from "@/components/ui/button"

type HeroVehicleFormProps = {
  isLoggedIn: boolean
  activeLabel: string | null
}

async function send(url: string, method: string, body: unknown) {
  return fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
}

export function HeroVehicleForm({ isLoggedIn, activeLabel }: HeroVehicleFormProps) {
  const router = useRouter()
  const [changing, setChanging] = useState(false)

  async function save({ vehicleId, label }: ChosenVehicle): Promise<string | void> {
    try {
      let response: Response
      if (isLoggedIn) {
        response = await send("/api/garage", "POST", { vehicleId })
        // A vehicle added to a garage that already has one does not become active by itself, and one
        // that is already in the garage answers 409. Either way the choice made here must be the
        // active vehicle, so the page that opens next matches what the toast says.
        if (response.ok || response.status === 409) {
          response = await send(`/api/garage/${vehicleId}`, "PATCH", { isActive: true })
        }
      } else {
        response = await send("/api/vehicle-choice", "POST", { vehicleId })
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        return body?.error?.message ?? "Something went wrong. Please try again."
      }
      toast.success(`Showing parts for ${label}`)
      setChanging(false)
      router.push("/products?fit=1")
      // The header (vehicle chip) belongs to the shared layout, which a plain navigation keeps as it was.
      router.refresh()
    } catch {
      return "Could not reach the server. Check your connection and try again."
    }
  }

  if (activeLabel && !changing) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-base">
          Showing parts for <strong>{activeLabel}</strong>
        </p>
        <Button type="button" variant="outline" className="h-11" onClick={() => setChanging(true)}>
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <VehicleChooser submitLabel="Show parts that fit" onSubmit={save} />
      {activeLabel && (
        <Button type="button" variant="ghost" className="h-11 self-start" onClick={() => setChanging(false)}>
          Cancel
        </Button>
      )}
    </div>
  )
}
