"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { FormField } from "@/components/shop/form-field"
import { Button } from "@/components/ui/button"
import { safeNext } from "@/lib/auth/next-url"
import { loginSchema, type LoginInput } from "@/lib/validation/auth"
import { Spinner } from "@/components/shop/skeletons"

type LoginFormProps = { next: string }

export function LoginForm({ next }: LoginFormProps) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) })

  async function onSubmit(values: LoginInput) {
    setFormError(null)
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        setFormError(body?.error?.message ?? "Something went wrong. Please try again.")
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
        autoComplete="current-password"
        required
        error={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" size="lg" className="h-11" disabled={isSubmitting}>
        {isSubmitting && <Spinner />}
        {isSubmitting ? "Logging in..." : "Log in"}
      </Button>
      <p className="text-sm text-muted-foreground">
        New here?{" "}
        <Link href={`/signup${nextQuery}`} className="text-primary underline underline-offset-4">
          Sign up
        </Link>
      </p>
    </form>
  )
}
