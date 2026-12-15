import { NextResponse } from "next/server"

import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { verifyPassword } from "@/lib/auth/password"
import { createSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { LOGIN_LIMIT, rateLimit } from "@/lib/rate-limit"
import { mergeVisitorVehicle } from "@/lib/vehicles"
import { loginSchema } from "@/lib/validation/auth"

// One message for every failure, so the response never says whether the email exists.
const BAD_LOGIN = "Email or password is incorrect"

// Checks the password and starts a session. Reads: users.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  rateLimit(request, "login", LOGIN_LIMIT)

  const parsed = loginSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  const { email, password } = parsed.data

  const found = await db.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, role: true, passwordHash: true },
  })

  const valid = await verifyPassword(password, found?.passwordHash ?? null)
  if (!found || !valid) throw new ApiError("UNAUTHENTICATED", BAD_LOGIN)

  await createSession(found.id)
  await mergeVisitorVehicle(found.id) // the vehicle a visitor picked joins the garage
  const { passwordHash: _omit, ...user } = found // eslint-disable-line @typescript-eslint/no-unused-vars -- the hash must not leave the server
  return NextResponse.json({ user })
})
