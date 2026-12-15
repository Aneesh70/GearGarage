import type { Metadata } from "next"

import { ProductForm } from "@/components/admin/product-form"
import { listVehicles } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"

export const metadata: Metadata = { title: "Admin: Add product" }

export default async function NewProductPage() {
  await requireAdmin("/admin/products/new")
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Add product</h1>
      <ProductForm vehicles={await listVehicles()} />
    </div>
  )
}
