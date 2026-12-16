import { describe, expect, it } from "vitest"

import { misfitLines } from "@/lib/fit-warnings"

describe("misfitLines", () => {
  const line = (name: string, fit: "fits" | "no-fit" | "unknown", available = true) => ({ name, fit, available })

  it("keeps only the lines that do not fit the vehicle", () => {
    const result = misfitLines([line("mats", "fits"), line("bike cover", "no-fit"), line("cable", "fits")])
    expect(result.map((item) => item.name)).toEqual(["bike cover"])
  })
  it("warns about nothing when there is no vehicle", () => {
    expect(misfitLines([line("mats", "unknown"), line("bike cover", "unknown")])).toEqual([])
  })
  it("leaves unavailable lines to their own notice", () => {
    expect(misfitLines([line("gone", "no-fit", false)])).toEqual([])
  })
})
