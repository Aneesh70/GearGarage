import { NextResponse } from "next/server"

import { handle } from "@/lib/api/errors"
import { assertSameOrigin } from "@/lib/api/origin"
import { requireUserApi } from "@/lib/auth/guards"
import { clearSession } from "@/lib/auth/session"

// Ends the session by clearing the cookie. Writes nothing to the database.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await requireUserApi()
  await clearSession()
  return NextResponse.json({ ok: true })
})
