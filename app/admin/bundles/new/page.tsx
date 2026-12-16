import type { Metadata } from "next"

import { BundleForm } from "@/components/admin/bundle-form"
import { listBundleProductChoices } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"

export const metadata: Metadata = { title: "Admin: Add bundle" }

export default async function NewBundlePage() {
  await requireAdmin("/admin/bundles/new")
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Add bundle</h1>
      <BundleForm products={await listBundleProductChoices()} />
    </div>
  )
}
