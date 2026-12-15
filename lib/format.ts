// Prices are whole rupees in the database; this is the only place they are formatted.
const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 })

// 1499 -> "Rs 1,499", 125000 -> "Rs 1,25,000"
export function formatRupees(amount: number): string {
  return `Rs ${rupees.format(amount)}`
}
