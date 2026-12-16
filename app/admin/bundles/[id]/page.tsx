import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { BundleForm } from "@/components/admin/bundle-form"
import { getAdminBundle, listBundleProductChoices } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"
import { positiveIdSchema } from "@/lib/validation/garage"

export const metadata: Metadata = { title: "Admin: Edit bundle" }

export default async function EditBundlePage({ params }: PageProps<"/admin/bundles/[id]">) {
  const { id: rawId } = await params
  await requireAdmin(`/admin/bundles/${rawId}`)

  const id = positiveIdSchema.safeParse(rawId)
  if (!id.success) notFound()
  const [bundle, products] = await Promise.all([getAdminBundle(id.data), listBundleProductChoices()])
  if (!bundle) notFound()

  // A hidden product in this bundle is still listed so the admin can see and remove it.
  const known = new Set(products.map((p) => p.id))
  const missing = bundle.items.filter((item) => !known.has(item.productId))
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit bundle</h1>
      {missing.length > 0 && (
        <p role="note" className="mb-4 max-w-2xl rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm">
          This bundle contains a hidden product. Remove it before saving.
        </p>
      )}
      <BundleForm products={products} bundleId={bundle.id} initial={{ name: bundle.name, price: bundle.price, isActive: bundle.isActive, items: bundle.items }} />
    </div>
  )
}
