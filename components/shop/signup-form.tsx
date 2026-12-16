"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { FormField } from "@/components/shop/form-field"
import { Button } from "@/components/ui/button"
import { safeNext } from "@/lib/auth/next-url"
import { PASSWORD_MIN, signupSchema, type SignupInput } from "@/lib/validation/auth"
import { Spinner } from "@/components/shop/skeletons"

type SignupFormProps = { next: string }

export function SignupForm({ next }: SignupFormProps) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({ resolver: zodResolver(signupSchema) })

  async function onSubmit(values: SignupInput) {
    setFormError(null)
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        const fields: Record<string, string> | undefined = body?.error?.fields
        if (fields) {
          // Show each server-side field error next to its field.
          for (const [name, message] of Object.entries(fields)) {
            if (name === "name" || name === "email" || name === "password") setError(name, { message })
          }
        } else {
          setFormError(body?.error?.message ?? "Something went wrong. Please try again.")
        }
        return
      }
      router.push(safeNext(next))
      router.refresh()
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.")
    }
  }

  const nextQuery = next === "/" ? "" : `?next=${encodeURIComponent(next)}`

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div role="alert" aria-live="assertive">
        {formError && (
          <p className="rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </p>
        )}
      </div>
      <FormField
        id="name"
        label="Name"
        autoComplete="name"
        required
        error={errors.name?.message}
        {...register("name")}
      />
      <FormField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        error={errors.email?.message}
        {...register("email")}
      />
      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        hint={`At least ${PASSWORD_MIN} characters`}
        error={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" size="lg" className="h-11" disabled={isSubmitting}>
        {isSubmitting && <Spinner />}
        {isSubmitting ? "Creating account..." : "Sign up"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Have an account?{" "}
        <Link href={`/login${nextQuery}`} className="text-primary underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  )
}
