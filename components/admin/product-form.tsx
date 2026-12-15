"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"
import { zodResolver } from "@hookform/resolvers/zod"

import { adminRequest } from "@/components/admin/request"
import { VehiclePicker, type PickerVehicle } from "@/components/admin/vehicle-picker"
import { FormField } from "@/components/shop/form-field"
import { Button, buttonVariants } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { isExternalImage } from "@/lib/image"
import { cn } from "@/lib/utils"
import { isValidImageUrl, productSchema } from "@/lib/validation/admin"
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/validation/catalogue"

type FormInput = z.input<typeof productSchema>
type FormOutput = z.output<typeof productSchema>

export type ProductFormInitial = FormOutput

const EMPTY: FormInput = {
  name: "",
  category: "covers",
  price: Number.NaN,
  stock: Number.NaN,
  imageUrl: "",
  description: "",
  isUniversal: false,
  isActive: true,
  vehicleIds: [],
}

const fieldClass =
  "w-full rounded-lg border border-input bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"

type Props = { vehicles: PickerVehicle[]; productId?: number; initial?: ProductFormInitial }

export function ProductForm({ vehicles, productId, initial }: Props) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(productSchema),
    defaultValues: initial ?? EMPTY,
  })
  const isUniversal = useWatch({ control, name: "isUniversal" })
  const imageUrl = useWatch({ control, name: "imageUrl" })
  const previewable = typeof imageUrl === "string" && isValidImageUrl(imageUrl.trim())

  async function onSubmit(values: FormOutput) {
    setFormError(null)
    const result = await adminRequest(
      productId ? "PATCH" : "POST",
      productId ? `/api/admin/products/${productId}` : "/api/admin/products",
      values,
    )
    if (!result.ok) {
      const known = new Set(Object.keys(EMPTY))
      let placed = false
      for (const [name, message] of Object.entries(result.fields)) {
        if (known.has(name)) {
          setError(name as keyof FormInput, { message })
          placed = true
        }
      }
      if (!placed) setFormError(result.message)
      toast.error("Could not save. Please check the form.")
      return
    }
    toast.success(productId ? "Product saved" : "Product added")
    router.push("/admin/products")
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex max-w-3xl flex-col gap-5">
      {formError && (
        <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {formError}
        </p>
      )}

      <FormField id="name" label="Name" required error={errors.name?.message} {...register("name")} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="category">
          Category<span aria-hidden="true"> *</span>
        </Label>
        <select
          id="category"
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={errors.category ? "category-error" : undefined}
          className={cn(fieldClass, "h-11")}
          {...register("category")}
        >
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </select>
        {errors.category && (
          <p id="category-error" className="text-sm text-destructive">
            {errors.category.message}
          </p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id="price"
          label="Price (Rs)"
          type="number"
          inputMode="numeric"
          required
          error={errors.price?.message}
          {...register("price", { valueAsNumber: true })}
        />
        <FormField
          id="stock"
          label="Stock"
          type="number"
          inputMode="numeric"
          required
          error={errors.stock?.message}
          {...register("stock", { valueAsNumber: true })}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <FormField
            id="imageUrl"
            label="Image URL"
            required
            hint="A /products/... path or an https:// address"
            error={errors.imageUrl?.message}
            {...register("imageUrl")}
          />
        </div>
        <div className="relative size-24 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-raised sm:mt-7" aria-hidden="true">
          {previewable && (
            <Image src={imageUrl.trim()} unoptimized={isExternalImage(imageUrl.trim())} alt="" fill sizes="96px" className="object-cover" />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">
          Description<span aria-hidden="true"> *</span>
        </Label>
        <textarea
          id="description"
          rows={4}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? "description-error" : undefined}
          className={cn(fieldClass, "py-2")}
          {...register("description")}
        />
        {errors.description && (
          <p id="description-error" className="text-sm text-destructive">
            {errors.description.message}
          </p>
        )}
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" className="size-5 accent-[var(--primary)]" {...register("isUniversal")} />
        Universal fit (fits every vehicle)
      </label>

      <div className="flex flex-col gap-1.5">
        <p id="fits-label" className="text-sm font-medium">
          Fits these vehicles
        </p>
        <Controller
          control={control}
          name="vehicleIds"
          render={({ field }) => (
            <VehiclePicker
              vehicles={vehicles}
              selected={field.value ?? []}
              onChange={field.onChange}
              disabled={isUniversal}
              describedBy={errors.vehicleIds ? "vehicleIds-error" : undefined}
            />
          )}
        />
        {errors.vehicleIds && (
          <p id="vehicleIds-error" className="text-sm text-destructive">
            {errors.vehicleIds.message}
          </p>
        )}
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" className="size-5 accent-[var(--primary)]" {...register("isActive")} />
        Active (visible in the store)
      </label>

      <div className="flex flex-wrap gap-3">
        <Link href="/admin/products" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-5")}>
          Cancel
        </Link>
        <Button type="submit" disabled={isSubmitting} className="h-11 px-5">
          {isSubmitting ? "Saving..." : "Save product"}
        </Button>
      </div>
    </form>
  )
}
