import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { hashPassword } from "@/lib/auth/password"
import { createSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { SIGNUP_LIMIT, rateLimit } from "@/lib/rate-limit"
import { mergeVisitorVehicle } from "@/lib/vehicles"
import { signupSchema } from "@/lib/validation/auth"

const DUPLICATE_EMAIL = "An account with this email already exists"

// Creates a shopper account and logs them in. Writes: users.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  rateLimit(request, "signup", SIGNUP_LIMIT)

  const parsed = signupSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  const { name, email, password } = parsed.data

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } })
  if (existing) throw new ApiError("CONFLICT", DUPLICATE_EMAIL, { fields: { email: DUPLICATE_EMAIL } })

  let user
  try {
    // The role is never taken from the request: new accounts are always shoppers.
    user = await db.user.create({
      data: { name, email, passwordHash: await hashPassword(password), role: "user" },
      select: { id: true, name: true, email: true, role: true },
    })
  } catch (error) {
    // Two signups with the same email at the same moment: the unique index decides.
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError("CONFLICT", DUPLICATE_EMAIL, { fields: { email: DUPLICATE_EMAIL } })
    }
    throw error
  }

  await createSession(user.id)
  await mergeVisitorVehicle(user.id) // the vehicle a visitor picked joins the garage
  return NextResponse.json({ user }, { status: 201 })
})
