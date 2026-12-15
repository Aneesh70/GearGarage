// Demo payment details are checked in the browser only. They are never sent to the server or
// stored (docs/design/05, section 6); the server records just the method and a generated reference.

export const CARD_DIGITS = 16
export const CVV_DIGITS = 3

export function cardNumberError(value: string): string | null {
  return /^\d+$/.test(value.replace(/\s/g, "")) && value.replace(/\s/g, "").length === CARD_DIGITS
    ? null
    : `Card number must be ${CARD_DIGITS} digits`
}

// "MM/YY"; the card is valid through the end of that month.
export function expiryError(value: string, now: Date = new Date()): string | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim())
  if (!match) return "Use the format MM/YY"
  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  if (month < 1 || month > 12) return "Month must be 01 to 12"
  const endOfMonth = new Date(year, month, 1)
  return endOfMonth > now ? null : "This card has expired"
}

export function cvvError(value: string): string | null {
  return new RegExp(`^\\d{${CVV_DIGITS}}$`).test(value.trim()) ? null : `CVV must be ${CVV_DIGITS} digits`
}

export function upiError(value: string): string | null {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(value.trim()) ? null : "Enter a UPI ID like name@bank"
}
