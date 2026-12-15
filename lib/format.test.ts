import { describe, expect, it } from "vitest"

import { formatCalendarDate, formatDate, formatRupees } from "@/lib/format"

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

describe("formatDate", () => {
  it("formats a moment in Indian time", () => {
    expect(formatDate(new Date("2026-12-14T10:00:00Z"))).toBe("14 Dec 2026")
  })
  it("moves a late-evening UTC time to the next day in India", () => {
    // 20:00 UTC on 14 Dec is 01:30 on 15 Dec in India (UTC+5:30)
    expect(formatDate(new Date("2026-12-14T20:00:00Z"))).toBe("15 Dec 2026")
  })
})

describe("formatCalendarDate", () => {
  it("keeps the stored day for a date-only value", () => {
    expect(formatCalendarDate(new Date("2026-12-22T00:00:00Z"))).toBe("22 Dec 2026")
  })
})
