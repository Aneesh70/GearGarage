import { describe, expect, it, vi } from "vitest"

// orders.ts imports the database client and server-only; only the pure helper is tested here.
vi.mock("server-only", () => ({}))
vi.mock("@/lib/db", () => ({ db: {} }))

import { formatOrderNumber } from "@/lib/orders"

describe("formatOrderNumber", () => {
  it.each([
    [1, "GG-1001"],
    [42, "GG-1042"],
    [9000, "GG-10000"],
  ])("order %i is %s", (id, expected) => {
    expect(formatOrderNumber(id)).toBe(expected)
  })
})
