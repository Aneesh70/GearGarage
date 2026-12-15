import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { SignupForm } from "@/components/shop/signup-form"
import { safeNext } from "@/lib/auth/next-url"
import { getSessionUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Create account" }

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const next = safeNext((await searchParams).next)
  if (await getSessionUser()) redirect("/")

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h1 className="mb-6 text-2xl font-semibold">Create account</h1>
        <SignupForm next={next} />
      </div>
    </div>
  )
}
