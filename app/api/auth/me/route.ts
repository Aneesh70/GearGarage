import { NextResponse } from "next/server"

import { handle } from "@/lib/api/errors"
import { getSessionUser } from "@/lib/auth/session"
import { db } from "@/lib/db"

// Who is logged in, and which vehicle is active. Reads: users, user_vehicles, vehicles.
export const GET = handle(async () => {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ user: null, activeVehicle: null })

  const active = await db.userVehicle.findFirst({
    where: { userId: user.id, isActive: true },
    select: { vehicle: { select: { id: true, type: true, brand: true, model: true, year: true } } },
  })
  return NextResponse.json({ user, activeVehicle: active?.vehicle ?? null })
})
