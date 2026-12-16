import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { requireAdmin } from "@/lib/auth/guards"

export const metadata: Metadata = { title: "Admin" }

// The admin lands on the dashboard.
export default async function AdminHome() {
  await requireAdmin("/admin")
  redirect("/admin/dashboard")
}
