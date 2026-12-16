import { redirect } from "next/navigation"

import { requireAdmin } from "@/lib/auth/guards"

// The admin lands on the dashboard.
export default async function AdminHome() {
  await requireAdmin("/admin")
  redirect("/admin/dashboard")
}
