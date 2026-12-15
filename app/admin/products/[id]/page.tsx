import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ProductForm } from "@/components/admin/product-form"
import { getAdminProduct, listVehicles } from "@/lib/admin"
import { requireAdmin } from "@/lib/auth/guards"
import { positiveIdSchema } from "@/lib/validation/garage"

export const metadata: Metadata = { title: "Admin: Edit product" }

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const { id: rawId } = await params
  await requireAdmin(`/admin/products/${rawId}`)

  const id = positiveIdSchema.safeParse(rawId)
  if (!id.success) notFound()
  const [product, vehicles] = await Promise.all([getAdminProduct(id.data), listVehicles()])
  if (!product) notFound()

  const { id: productId, ...initial } = product
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit product</h1>
      <ProductForm vehicles={vehicles} productId={productId} initial={initial} />
    </div>
  )
}
