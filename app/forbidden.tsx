import type { Metadata } from "next"
import { Lock } from "lucide-react"

import { StatusPage } from "@/components/shop/status-page"

export const metadata: Metadata = { title: "No access" }

// Rendered when a page calls forbidden(), for example a shopper opening /admin.
export default function Forbidden() {
  return (
    <StatusPage
      icon={Lock}
      title="You do not have access to this page"
      message="This area is only for store administrators."
    />
  )
}
