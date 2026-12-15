"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { VehicleChooser, type ChosenVehicle } from "@/components/shop/vehicle-chooser"

export function GarageAddForm() {
  const router = useRouter()

  async function add({ vehicleId, label }: ChosenVehicle): Promise<string | void> {
    try {
      const response = await fetch("/api/garage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        return body?.error?.message ?? "Something went wrong. Please try again."
      }
      toast.success(`${label} added to your garage`)
      router.refresh()
    } catch {
      return "Could not reach the server. Check your connection and try again."
    }
  }

  return <VehicleChooser submitLabel="Save vehicle" onSubmit={add} />
}
