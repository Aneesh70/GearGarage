import "server-only"

import bcrypt from "bcryptjs"

const BCRYPT_COST = 10

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST)
}

// Compared when the email is unknown, so a login for a missing account takes about as long
// as one for a real account and does not reveal which emails are registered.
let dummyHash: Promise<string> | undefined

export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  if (hash === null) {
    dummyHash ??= bcrypt.hash("not-a-real-password", BCRYPT_COST)
    await bcrypt.compare(password, await dummyHash)
    return false
  }
  return bcrypt.compare(password, hash)
}
