import type { Metadata } from "next"
import { SearchX } from "lucide-react"

import { StatusPage } from "@/components/shop/status-page"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound() {
  return (
    <StatusPage
      icon={SearchX}
      title="Page not found"
      message="We could not find that page."
    />
  )
}
