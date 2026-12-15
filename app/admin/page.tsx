import { redirect } from "next/navigation"

import { requireAdmin } from "@/lib/auth/guards"

// The dashboard comes later (O-5); until then the admin lands on the product list.
export default async function AdminHome() {
  await requireAdmin("/admin")
  redirect("/admin/products")
}
