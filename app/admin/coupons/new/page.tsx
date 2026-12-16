import type { Metadata } from "next"

import { CouponForm } from "@/components/admin/coupon-form"
import { requireAdmin } from "@/lib/auth/guards"

export const metadata: Metadata = { title: "Admin: Add coupon" }

export default async function NewCouponPage() {
  await requireAdmin("/admin/coupons/new")
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Add coupon</h1>
      <CouponForm />
    </div>
  )
}
