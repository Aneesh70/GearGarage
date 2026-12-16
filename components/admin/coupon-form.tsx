"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"
import { zodResolver } from "@hookform/resolvers/zod"

import { adminRequest } from "@/components/admin/request"
import { FormField } from "@/components/shop/form-field"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { couponSchema, type CouponInput } from "@/lib/validation/coupons"
import { Spinner } from "@/components/shop/skeletons"

type FormInput = z.input<typeof couponSchema>

const EMPTY: FormInput = { code: "", type: "percent", value: Number.NaN, minOrder: 0, expiresOn: "", oneUsePerUser: true }

export function CouponForm({ couponId, initial }: { couponId?: number; initial?: CouponInput }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, CouponInput>({ resolver: zodResolver(couponSchema), defaultValues: initial ?? EMPTY })
  const type = useWatch({ control, name: "type" })

  async function onSubmit(values: CouponInput) {
    setFormError(null)
    const result = await adminRequest(couponId ? "PATCH" : "POST", couponId ? `/api/admin/coupons/${couponId}` : "/api/admin/coupons", values)
    if (!result.ok) {
      const known = Object.entries(result.fields).filter(([name]) => name in EMPTY)
      for (const [name, message] of known) setError(name as keyof FormInput, { message })
      if (known.length === 0) setFormError(result.message)
      toast.error("Could not save. Please check the form.")
      return
    }
    toast.success(couponId ? "Coupon saved" : "Coupon added")
    router.push("/admin/coupons")
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex max-w-md flex-col gap-5">
      {formError && (
        <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {formError}
        </p>
      )}
      <FormField id="code" label="Code" required autoComplete="off" hint="3 to 20 letters and numbers" error={errors.code?.message} {...register("code")} />
      <fieldset className="flex gap-3">
        <legend className="mb-1.5 text-sm font-medium">Discount type</legend>
        {(["percent", "amount"] as const).map((option) => (
          <label key={option} className="flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10">
            <input type="radio" value={option} className="size-4 accent-primary" {...register("type")} />
            {option === "percent" ? "Percent" : "Amount"}
          </label>
        ))}
      </fieldset>
      <FormField
        id="value"
        label={type === "amount" ? "Amount off (Rs)" : "Percent off"}
        type="number"
        inputMode="numeric"
        required
        error={errors.value?.message}
        {...register("value", { valueAsNumber: true })}
      />
      <FormField
        id="minOrder"
        label="Minimum order (Rs)"
        type="number"
        inputMode="numeric"
        required
        hint="0 for no minimum"
        error={errors.minOrder?.message}
        {...register("minOrder", { valueAsNumber: true })}
      />
      <FormField
        id="expiresOn"
        label="Expiry date"
        type="date"
        required
        hint="Valid until the end of this day in India. A past date ends the coupon."
        error={errors.expiresOn?.message}
        {...register("expiresOn")}
      />
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" className="size-5 accent-[var(--primary)]" {...register("oneUsePerUser")} />
        One use per user
      </label>
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/coupons" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-5")}>
          Cancel
        </Link>
        <Button type="submit" disabled={isSubmitting} className="h-11 px-5">
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Saving..." : "Save coupon"}
        </Button>
      </div>
    </form>
  )
}
