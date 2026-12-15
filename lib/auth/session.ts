import "server-only"

import { cache } from "react"
import { cookies } from "next/headers"
import { SignJWT, jwtVerify } from "jose"

import { db } from "@/lib/db"

export const SESSION_COOKIE = "gg_session"
const SESSION_DAYS = 7
const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60
const MIN_SECRET_LENGTH = 32

export type SessionUser = {
  id: number
  name: string
  email: string
  role: "user" | "admin"
}

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`SESSION_SECRET must be set and at least ${MIN_SECRET_LENGTH} characters long.`)
  }
  return new TextEncoder().encode(secret)
}

// The token holds only the user id and an expiry. The role is never read from it:
// getSessionUser() looks the user up again, so a role change applies at once.
export async function createSession(userId: number): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey())

  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  })
}

export async function clearSession(): Promise<void> {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  })
}

// The logged-in user, or null. Cached for one request so layouts, pages and handlers can all
// ask without repeating the database query. Never returns the password hash.
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null

  let userId: number
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] })
    userId = Number(payload.sub)
  } catch {
    return null // bad signature, expired, or malformed
  }
  if (!Number.isInteger(userId) || userId <= 0) return null

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  })
  return user
})
