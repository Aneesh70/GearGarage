"use client"

import { useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/shop/skeletons"

type VehicleType = "car" | "bike"
type YearOption = { year: number; vehicleId: number }

export type ChosenVehicle = { vehicleId: number; label: string }

type VehicleChooserProps = {
  submitLabel: string
  // Called with the chosen vehicle; return an error message to show under the form.
  onSubmit: (vehicle: ChosenVehicle) => Promise<string | void>
  className?: string
}

const selectClass =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 md:text-sm"

// Type, then brand, then model, then year. Each dropdown stays disabled until the one before it
// is chosen, and its options come from the vehicles table through GET /api/vehicles.
export function VehicleChooser({ submitLabel, onSubmit, className }: VehicleChooserProps) {
  const baseId = useId()
  const [type, setType] = useState<VehicleType | "">("")
  const [brands, setBrands] = useState<string[]>([])
  const [brand, setBrand] = useState("")
  const [models, setModels] = useState<string[]>([])
  const [model, setModel] = useState("")
  const [years, setYears] = useState<YearOption[]>([])
  const [vehicleId, setVehicleId] = useState("")
  const [loading, setLoading] = useState<"brands" | "models" | "years" | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Loads one dropdown level from the database. If the user changes their mind while a request
  // is in flight, the older answer is ignored.
  const latest = useRef(0)
  function load(level: "brands" | "models" | "years", query: Record<string, string>) {
    const request = ++latest.current
    setLoading(level)
    setLoadError(null)
    fetch(`/api/vehicles?${new URLSearchParams(query)}`)
      .then((response) => {
        if (!response.ok) throw new Error("load failed")
        return response.json()
      })
      .then((data) => {
        if (request !== latest.current) return
        if (level === "brands") setBrands(data.brands)
        else if (level === "models") setModels(data.models)
        else setYears(data.years)
        setLoading(null)
      })
      .catch(() => {
        if (request !== latest.current) return
        setLoading(null)
        setLoadError("Could not load the options. Check your connection and try again.")
      })
  }

  function chooseType(next: VehicleType) {
    setType(next)
    setBrand("")
    setModel("")
    setVehicleId("")
    setBrands([])
    setModels([])
    setYears([])
    setSubmitError(null)
    load("brands", { type: next })
  }

  function chooseBrand(next: string) {
    setBrand(next)
    setModel("")
    setVehicleId("")
    setModels([])
    setYears([])
    setSubmitError(null)
    if (next && type) load("models", { type, brand: next })
  }

  function chooseModel(next: string) {
    setModel(next)
    setVehicleId("")
    setYears([])
    setSubmitError(null)
    if (next && type) load("years", { type, brand, model: next })
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const chosen = years.find((option) => String(option.vehicleId) === vehicleId)
    if (!chosen) {
      setSubmitError("Choose the year to continue")
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    const error = await onSubmit({ vehicleId: chosen.vehicleId, label: `${brand} ${model} ${chosen.year}` })
    setSubmitting(false)
    if (error) setSubmitError(error)
  }

  const errorId = `${baseId}-error`
  const status =
    loading === "brands"
      ? "Loading brands"
      : loading === "models"
        ? "Loading models"
        : loading === "years"
          ? "Loading years"
          : ""

  return (
    <form onSubmit={submit} noValidate className={cn("flex flex-col gap-4", className)}>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Vehicle type</legend>
        <div className="flex gap-3">
          {(["car", "bike"] as const).map((option) => (
            <label
              key={option}
              className="flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 sm:flex-none sm:min-w-28"
            >
              <input
                type="radio"
                name={`${baseId}-type`}
                value={option}
                checked={type === option}
                onChange={() => chooseType(option)}
                className="size-4 accent-primary"
              />
              {option === "car" ? "Car" : "Bike"}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${baseId}-brand`}>Brand</Label>
          <select
            id={`${baseId}-brand`}
            value={brand}
            disabled={!type || brands.length === 0}
            onChange={(event) => chooseBrand(event.target.value)}
            className={selectClass}
          >
            <option value="">{type ? "Choose a brand" : "Choose a type first"}</option>
            {brands.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${baseId}-model`}>Model</Label>
          <select
            id={`${baseId}-model`}
            value={model}
            disabled={!brand || models.length === 0}
            onChange={(event) => chooseModel(event.target.value)}
            className={selectClass}
          >
            <option value="">{brand ? "Choose a model" : "Choose a brand first"}</option>
            {models.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${baseId}-year`}>Year</Label>
          <select
            id={`${baseId}-year`}
            value={vehicleId}
            disabled={!model || years.length === 0}
            onChange={(event) => {
              setVehicleId(event.target.value)
              setSubmitError(null)
            }}
            aria-invalid={submitError ? true : undefined}
            aria-describedby={submitError ? errorId : undefined}
            className={selectClass}
          >
            <option value="">{model ? "Choose a year" : "Choose a model first"}</option>
            {years.map((option) => (
              <option key={option.vehicleId} value={option.vehicleId}>
                {option.year}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>
      <div role="alert" aria-live="assertive">
        {(loadError || submitError) && (
          <p id={errorId} className="text-sm text-destructive">
            {loadError ?? submitError}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" className="h-11 sm:self-start" disabled={submitting}>
        {submitting && <Spinner />}
        {submitting ? "Saving..." : submitLabel}
      </Button>
    </form>
  )
}
