import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CouponForm } from "@/components/admin/coupon-form"
import { requireAdmin } from "@/lib/auth/guards"
import { getCouponForm } from "@/lib/coupons"
import { positiveIdSchema } from "@/lib/validation/garage"

export const metadata: Metadata = { title: "Admin: Edit coupon" }

export default async function EditCouponPage({ params }: PageProps<"/admin/coupons/[id]">) {
  const { id: rawId } = await params
  await requireAdmin(`/admin/coupons/${rawId}`)

  const id = positiveIdSchema.safeParse(rawId)
  if (!id.success) notFound()
  const coupon = await getCouponForm(id.data)
  if (!coupon) notFound()

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit coupon</h1>
      <CouponForm couponId={id.data} initial={coupon} />
    </div>
  )
}
