import { describe, expect, it } from "vitest"

import { safeNext } from "@/lib/auth/next-url"

describe("safeNext (no open redirect through ?next=)", () => {
  it("keeps a same-site path, including its query", () => {
    expect(safeNext("/orders")).toBe("/orders")
    expect(safeNext("/products?q=a&b=c")).toBe("/products?q=a&b=c")
    expect(safeNext("/admin/orders/5")).toBe("/admin/orders/5")
  })
  it("falls back to / for anything that could leave the site", () => {
    for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "http://evil.example", "javascript:alert(1)", "evil.example", "%2f%2fevil.example"]) {
      expect(safeNext(bad)).toBe("/")
    }
  })
  it("rejects control characters that can hide a second slash", () => {
    expect(safeNext("/\t/evil.example")).toBe("/")
    expect(safeNext("/ok\npath")).toBe("/")
    expect(safeNext("/\u0000x")).toBe("/")
  })
  it("rejects empty, missing and over-long values", () => {
    expect(safeNext(undefined)).toBe("/")
    expect(safeNext(null)).toBe("/")
    expect(safeNext("")).toBe("/")
    expect(safeNext("/" + "a".repeat(600))).toBe("/")
  })
  it("uses the first value when ?next= is repeated", () => {
    expect(safeNext(["/cart", "//evil.example"])).toBe("/cart")
    expect(safeNext(["//evil.example", "/cart"])).toBe("/")
  })
})
