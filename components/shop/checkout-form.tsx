"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import * as z from "zod"
import { zodResolver } from "@hookform/resolvers/zod"

import { FormField } from "@/components/shop/form-field"
import { Button } from "@/components/ui/button"
import { checkoutSchema } from "@/lib/validation/checkout"
import { cardNumberError, cvvError, expiryError, upiError } from "@/lib/validation/payment"

// The fake payment "processes" for this long in the browser before the order is confirmed.
const PROCESSING_MS = 2000

// Address fields go to the server. The card and UPI fields exist only in this form: they are
// checked here and never sent anywhere (docs/design/05, section 6).
const formSchema = checkoutSchema
  .extend({
    cardNumber: z.string().optional(),
    expiry: z.string().optional(),
    cvv: z.string().optional(),
    upiId: z.string().optional(),
  })
  .superRefine((values, context) => {
    const checks =
      values.paymentMethod === "card"
        ? ([
            ["cardNumber", cardNumberError(values.cardNumber ?? "")],
            ["expiry", expiryError(values.expiry ?? "")],
            ["cvv", cvvError(values.cvv ?? "")],
          ] as const)
        : ([["upiId", upiError(values.upiId ?? "")]] as const)
    for (const [path, message] of checks) {
      if (message) context.addIssue({ code: "custom", path: [path], message })
    }
  })

type FormValues = z.infer<typeof formSchema>
type Shortage = { productId: number; name: string; requested: number; available: number }

export function CheckoutForm({ total, blocked }: { total: string; blocked: boolean }) {
  const router = useRouter()
  const [stage, setStage] = useState<"idle" | "processing" | "done">("idle")
  const [formError, setFormError] = useState<string | null>(null)
  const [shortages, setShortages] = useState<Shortage[]>([])
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { paymentMethod: "card" },
  })
  const method = useWatch({ control, name: "paymentMethod" })
  const busy = stage !== "idle"

  async function onSubmit(values: FormValues) {
    setFormError(null)
    setShortages([])
    setStage("processing")
    try {
      // Only the address and the payment method are sent; never the card or UPI details.
      const body = {
        name: values.name,
        phone: values.phone,
        address: values.address,
        city: values.city,
        pincode: values.pincode,
        paymentMethod: values.paymentMethod,
      }
      const [response] = await Promise.all([
        fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        new Promise((resolve) => setTimeout(resolve, PROCESSING_MS)),
      ])
      const data = await response.json().catch(() => null)

      if (!response.ok) {
        setStage("idle")
        const fields: Record<string, string> | undefined = data?.error?.fields
        if (fields) {
          for (const [name, message] of Object.entries(fields)) {
            if (["name", "phone", "address", "city", "pincode", "paymentMethod"].includes(name)) {
              setError(name as keyof FormValues, { message })
            }
          }
        }
        setShortages(data?.error?.details?.shortages ?? [])
        setFormError(data?.error?.message ?? "Something went wrong. Nothing was charged. Please try again.")
        return
      }
      setStage("done")
      router.push(`/checkout/success/${data.orderId}`)
      router.refresh()
    } catch {
      setStage("idle")
      setFormError("Could not reach the server. Nothing was charged. Check your connection and try again.")
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div role="alert" aria-live="assertive">
        {formError && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            <p>{formError}</p>
            {shortages.length > 1 && (
              <ul className="mt-1 list-disc pl-5">
                {shortages.map((item) => (
                  <li key={item.productId}>
                    {item.name}: {item.available} left, you have {item.requested}
                  </li>
                ))}
              </ul>
            )}
            {shortages.length > 0 && (
              <Link href="/cart" className="mt-2 inline-flex min-h-11 items-center underline">
                Update cart
              </Link>
            )}
          </div>
        )}
      </div>

      <section aria-labelledby="address-heading" className="flex flex-col gap-4">
        <h2 id="address-heading">1. Delivery address</h2>
        <FormField id="name" label="Full name" autoComplete="name" required error={errors.name?.message} {...register("name")} />
        <FormField
          id="phone"
          label="Phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required
          hint="10 digits"
          error={errors.phone?.message}
          {...register("phone")}
        />
        <FormField
          id="address"
          label="Address"
          autoComplete="street-address"
          required
          error={errors.address?.message}
          {...register("address")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="city" label="City" autoComplete="address-level2" required error={errors.city?.message} {...register("city")} />
          <FormField
            id="pincode"
            label="Pincode"
            inputMode="numeric"
            autoComplete="postal-code"
            required
            hint="6 digits"
            error={errors.pincode?.message}
            {...register("pincode")}
          />
        </div>
      </section>

      <section aria-labelledby="payment-heading" className="flex flex-col gap-4">
        <h2 id="payment-heading">2. Payment (demo only)</h2>
        <fieldset className="flex gap-3">
          <legend className="sr-only">Payment method</legend>
          {(["card", "upi"] as const).map((option) => (
            <label
              key={option}
              className="flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 sm:flex-none sm:min-w-28"
            >
              <input type="radio" value={option} className="size-4 accent-primary" {...register("paymentMethod")} />
              {option === "card" ? "Card" : "UPI"}
            </label>
          ))}
        </fieldset>

        {method === "card" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField
                id="cardNumber"
                label="Card number"
                inputMode="numeric"
                autoComplete="off"
                required
                hint="Any 16 digits. Demo only: never sent or stored."
                error={errors.cardNumber?.message}
                {...register("cardNumber")}
              />
            </div>
            <FormField id="expiry" label="Expiry (MM/YY)" autoComplete="off" required error={errors.expiry?.message} {...register("expiry")} />
            <FormField id="cvv" label="CVV" inputMode="numeric" autoComplete="off" required error={errors.cvv?.message} {...register("cvv")} />
          </div>
        ) : (
          <FormField
            id="upiId"
            label="UPI ID"
            autoComplete="off"
            required
            hint="For example name@bank. Demo only: never sent or stored."
            error={errors.upiId?.message}
            {...register("upiId")}
          />
        )}
      </section>

      <Button type="submit" size="lg" className="h-11 w-full sm:w-auto sm:min-w-56" disabled={busy || blocked}>
        {stage === "processing" ? "Processing payment..." : stage === "done" ? "Payment successful" : `Pay ${total}`}
      </Button>
      <p role="status" className="sr-only">
        {stage === "processing" ? "Processing payment" : stage === "done" ? "Payment successful" : ""}
      </p>
    </form>
  )
}
