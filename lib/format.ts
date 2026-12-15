// Prices are whole rupees in the database; this is the only place they are formatted.
const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 })

// 1499 -> "Rs 1,499", 125000 -> "Rs 1,25,000"
export function formatRupees(amount: number): string {
  return `Rs ${rupees.format(amount)}`
}

// Dates are shown in Indian time (the project rule: "today" is computed in Asia/Kolkata).
const orderDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
})

// A moment in time, for example when an order was placed: "14 Dec 2026".
export function formatDate(date: Date): string {
  return orderDate.format(date)
}

// A calendar date with no time (the `install_date` column): read in UTC so the day never shifts.
const calendarDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

export function formatCalendarDate(date: Date): string {
  return calendarDate.format(date)
}
