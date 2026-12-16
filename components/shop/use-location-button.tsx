"use client"

import { LoaderCircle, MapPin } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"

export type FoundPlace = { city?: string; pincode?: string }

// How long to wait for the browser to give a position before giving up.
const POSITION_TIMEOUT_MS = 10_000
const TYPE_IT = "Please type your city and pincode."
const DENIED = `Location permission denied. ${TYPE_IT}`
const NOT_FOUND = `We could not find your location. ${TYPE_IT}`
const LOOKUP_FAILED = `We could not look up your address. ${TYPE_IT}`

type Result = { kind: "idle" | "working" } | { kind: "done" | "error"; message: string }

// "Use my location" (S-6): reads the browser position, asks our server for the city and pincode,
// and hands them to the form. Any problem leaves the form untouched and editable (T-14).
export function UseLocationButton({ onFound }: { onFound: (place: FoundPlace) => void }) {
  const [result, setResult] = useState<Result>({ kind: "idle" })
  const working = result.kind === "working"

  function fail(message: string) {
    setResult({ kind: "error", message })
  }

  async function lookUp(latitude: number, longitude: number) {
    try {
      const response = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}`)
      const data: FoundPlace | null = response.ok ? await response.json().catch(() => null) : null
      if (!data || (!data.city && !data.pincode)) return fail(LOOKUP_FAILED)
      onFound({ city: data.city, pincode: data.pincode })
      const missing = !data.city ? "city" : !data.pincode ? "pincode" : null
      setResult({
        kind: "done",
        message: missing
          ? `Filled your ${data.city ? "city" : "pincode"}. Please type your ${missing}.`
          : "Filled your city and pincode. Please check them.",
      })
    } catch {
      fail(LOOKUP_FAILED)
    }
  }

  function start() {
    if (working) return
    if (typeof navigator === "undefined" || !navigator.geolocation) return fail(DENIED)
    setResult({ kind: "working" })
    navigator.geolocation.getCurrentPosition(
      (position) => void lookUp(position.coords.latitude, position.coords.longitude),
      (error) => fail(error.code === error.PERMISSION_DENIED ? DENIED : NOT_FOUND),
      { timeout: POSITION_TIMEOUT_MS, maximumAge: 60_000 },
    )
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button type="button" variant="outline" className="h-11 px-4 text-sm" onClick={start} disabled={working}>
        {working ? <LoaderCircle aria-hidden className="animate-spin" /> : <MapPin aria-hidden />}
        {working ? "Finding your location..." : "Use my location"}
      </Button>
      <p role="status" aria-live="polite" className={result.kind === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {(result.kind === "done" || result.kind === "error") && result.message}
      </p>
    </div>
  )
}
