import { describe, expect, it } from "vitest"

import { formatRupees } from "@/lib/format"

describe("formatRupees", () => {
  it.each([
    [0, "Rs 0"],
    [499, "Rs 499"],
    [1499, "Rs 1,499"],
    [125000, "Rs 1,25,000"],
  ])("formats %i as %s", (amount, expected) => {
    expect(formatRupees(amount)).toBe(expected)
  })
})
