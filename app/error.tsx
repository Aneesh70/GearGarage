"use client"

import { TriangleAlert } from "lucide-react"

import { StatusPage } from "@/components/shop/status-page"
import { Button } from "@/components/ui/button"

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string }
  // retry() asks the server again; reset() would only redraw the same failure.
  retry: () => void
}) {
  // The error details stay on the server; the shopper only sees a friendly message.
  return (
    <StatusPage
      icon={TriangleAlert}
      title="Something went wrong"
      message="Please try again."
      action={
        <Button className="h-11 px-4" onClick={() => retry()}>
          Try again
        </Button>
      }
    />
  )
}
