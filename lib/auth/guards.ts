import "server-only"

import { forbidden, redirect } from "next/navigation"

import { ApiError } from "@/lib/api/errors"
import { safeNext } from "@/lib/auth/next-url"
import { getSessionUser, type SessionUser } from "@/lib/auth/session"

// Page guards: a visitor is sent to the login page and brought back afterwards.
function loginUrl(nextPath: string): string {
  return `/login?next=${encodeURIComponent(safeNext(nextPath))}`
}

export async function requireUser(nextPath: string): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect(loginUrl(nextPath))
  return user
}

// Logged out: redirect to login. Logged in as a shopper: the 403 page.
export async function requireAdmin(nextPath: string): Promise<SessionUser> {
  const user = await requireUser(nextPath)
  if (user.role !== "admin") forbidden()
  return user
}

// Route handler guards: JSON errors instead of redirects.
export async function requireUserApi(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) throw new ApiError("UNAUTHENTICATED", "Please log in to continue")
  return user
}

export async function requireAdminApi(): Promise<SessionUser> {
  const user = await requireUserApi()
  if (user.role !== "admin") throw new ApiError("FORBIDDEN", "You do not have access to this action")
  return user
}
