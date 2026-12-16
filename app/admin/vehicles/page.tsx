import type { Metadata } from "next"

import { Suspense } from "react"
import { VehicleAddForm } from "@/components/admin/vehicle-add-form"
import { listVehicles } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"
import { RowsSkeleton } from "@/components/shop/skeletons"

export const metadata: Metadata = { title: "Admin: Vehicles" }

export default async function AdminVehiclesPage() {
  await requireAdmin("/admin/vehicles")
  return (
    <Suspense fallback={<RowsSkeleton label="vehicles" />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const vehicles = await listVehicles()

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Vehicles</h1>
      <VehicleAddForm />
      <h2 className="mb-3 text-lg font-semibold">All vehicles ({vehicles.length})</h2>
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border text-muted-foreground">
          <tr>
            <th scope="col" className="py-2 pr-3 font-medium">Type</th>
            <th scope="col" className="py-2 pr-3 font-medium">Brand</th>
            <th scope="col" className="py-2 pr-3 font-medium">Model</th>
            <th scope="col" className="py-2 text-right font-medium">Year</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map((v) => (
            <tr key={v.id} className="border-b border-border">
              <td className="py-2 pr-3">{v.type === "car" ? "Car" : "Bike"}</td>
              <td className="py-2 pr-3">{v.brand}</td>
              <td className="py-2 pr-3">{v.model}</td>
              <td className="tabular py-2 text-right">{v.year}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
