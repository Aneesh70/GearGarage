import { describe, expect, it } from "vitest"

import { nextStatus } from "@/lib/order-status"

describe("nextStatus", () => {
  it("moves forward one step at a time", () => {
    expect(nextStatus("placed")).toBe("shipped")
    expect(nextStatus("shipped")).toBe("delivered")
  })
  it("has no step after delivered", () => {
    expect(nextStatus("delivered")).toBeNull()
  })
})
