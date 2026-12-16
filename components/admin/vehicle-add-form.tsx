"use client"

import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"
import { zodResolver } from "@hookform/resolvers/zod"

import { adminRequest } from "@/components/admin/request"
import { FormField } from "@/components/shop/form-field"
import { Button } from "@/components/ui/button"
import { vehicleSchema } from "@/lib/validation/admin"
import { Spinner } from "@/components/shop/skeletons"

type FormValues = z.infer<typeof vehicleSchema>

export function VehicleAddForm() {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: { type: "car", brand: "", model: "", year: Number.NaN },
  })

  async function onSubmit(values: FormValues) {
    const result = await adminRequest("POST", "/api/admin/vehicles", values)
    if (!result.ok) {
      const fields = Object.entries(result.fields)
      if (fields.length === 0) toast.error(result.message)
      for (const [name, message] of fields) setError(name as keyof FormValues, { message })
      return
    }
    toast.success(`${values.brand} ${values.model} ${values.year} added`)
    reset({ type: values.type, brand: "", model: "", year: Number.NaN })
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mb-8 flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Add a vehicle</h2>
      <fieldset className="flex flex-wrap gap-3">
        <legend className="mb-1.5 text-sm font-medium">Type</legend>
        {(["car", "bike"] as const).map((type) => (
          <label
            key={type}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-4 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10"
          >
            <input type="radio" value={type} className="size-4 accent-[var(--primary)]" {...register("type")} />
            {type === "car" ? "Car" : "Bike"}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="brand" label="Brand" required error={errors.brand?.message} {...register("brand")} />
        <FormField id="model" label="Model" required error={errors.model?.message} {...register("model")} />
        <FormField
          id="year"
          label="Year"
          type="number"
          inputMode="numeric"
          required
          error={errors.year?.message}
          {...register("year", { valueAsNumber: true })}
        />
      </div>
      <div>
        <Button type="submit" disabled={isSubmitting} className="h-11 px-5">
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Adding..." : "Add vehicle"}
        </Button>
      </div>
    </form>
  )
}
