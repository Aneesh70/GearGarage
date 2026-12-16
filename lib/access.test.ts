import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// The access matrix (S-1, docs/design/02): one line per page and per API route saying who may
// use it. The test below reads the real source files and fails when a file is missing from this
// table (so a new route forces a decision), or when its guard, Origin check or rate limit is gone.

type Level = "public" | "user" | "admin"

type RouteRule = { level: Level; rateLimited?: boolean }
type PageRule = { level: Level | "guest-only" }

const ROUTES: Record<string, RouteRule> = {
  "admin/ai/describe/route.ts": { level: "admin", rateLimited: true },
  "admin/bundles/[id]/route.ts": { level: "admin", rateLimited: true },
  "admin/bundles/route.ts": { level: "admin", rateLimited: true },
  "admin/coupons/[id]/route.ts": { level: "admin", rateLimited: true },
  "admin/coupons/route.ts": { level: "admin", rateLimited: true },
  "admin/dashboard/route.ts": { level: "admin" },
  "admin/orders/[id]/route.ts": { level: "admin" },
  "admin/orders/[id]/status/route.ts": { level: "admin", rateLimited: true },
  "admin/orders/route.ts": { level: "admin" },
  "admin/products/[id]/route.ts": { level: "admin", rateLimited: true },
  "admin/products/route.ts": { level: "admin", rateLimited: true },
  "admin/vehicles/route.ts": { level: "admin", rateLimited: true },
  "ai/fit-check/route.ts": { level: "public", rateLimited: true },
  "products/[id]/reviews/route.ts": { level: "user", rateLimited: true },
  "auth/login/route.ts": { level: "public", rateLimited: true },
  "auth/logout/route.ts": { level: "user" },
  "auth/me/route.ts": { level: "public" },
  "auth/signup/route.ts": { level: "public", rateLimited: true },
  "bundles/route.ts": { level: "public" },
  "cart/bundles/[bundleId]/route.ts": { level: "user" },
  "cart/bundles/route.ts": { level: "user" },
  "cart/[productId]/route.ts": { level: "user" },
  "cart/route.ts": { level: "user" },
  "notify/[productId]/route.ts": { level: "user", rateLimited: true },
  "coupons/validate/route.ts": { level: "user", rateLimited: true },
  "wishlist/[productId]/route.ts": { level: "user", rateLimited: true },
  "checkout/route.ts": { level: "user", rateLimited: true },
  "geocode/route.ts": { level: "user", rateLimited: true },
  "garage/[vehicleId]/route.ts": { level: "user" },
  "garage/route.ts": { level: "user" },
  "orders/[id]/route.ts": { level: "user" },
  "orders/route.ts": { level: "user" },
  "products/[id]/route.ts": { level: "public" },
  "products/route.ts": { level: "public" },
  "vehicle-choice/route.ts": { level: "public", rateLimited: true },
  "vehicles/route.ts": { level: "public" },
}

const PAGES: Record<string, PageRule> = {
  "(auth)/login/page.tsx": { level: "guest-only" },
  "(auth)/signup/page.tsx": { level: "guest-only" },
  "(shop)/bundles/page.tsx": { level: "public" },
  "(shop)/cart/page.tsx": { level: "user" },
  "(shop)/checkout/page.tsx": { level: "user" },
  "(shop)/checkout/success/[orderId]/page.tsx": { level: "user" },
  "(shop)/garage/page.tsx": { level: "user" },
  "(shop)/orders/[id]/page.tsx": { level: "user" },
  "(shop)/orders/page.tsx": { level: "user" },
  "(shop)/wishlist/page.tsx": { level: "user" },
  "(shop)/products/(catalogue)/page.tsx": { level: "public" },
  "(shop)/products/[id]/page.tsx": { level: "public" },
  "admin/bundles/[id]/page.tsx": { level: "admin" },
  "admin/dashboard/page.tsx": { level: "admin" },
  "admin/coupons/page.tsx": { level: "admin" },
  "admin/coupons/new/page.tsx": { level: "admin" },
  "admin/coupons/[id]/page.tsx": { level: "admin" },
  "admin/bundles/new/page.tsx": { level: "admin" },
  "admin/bundles/page.tsx": { level: "admin" },
  "admin/orders/[id]/page.tsx": { level: "admin" },
  "admin/orders/page.tsx": { level: "admin" },
  "admin/page.tsx": { level: "admin" },
  "admin/products/[id]/page.tsx": { level: "admin" },
  "admin/products/new/page.tsx": { level: "admin" },
  "admin/products/page.tsx": { level: "admin" },
  "admin/vehicles/page.tsx": { level: "admin" },
  "page.tsx": { level: "public" },
}

// The admin layout draws the sidebar only for an admin and must NOT redirect: it cannot know the
// requested path, so a redirect there would send visitors to /login?next=/admin for every page.
// The pages carry the guard (checked above).
const ADMIN_LAYOUT = "admin/layout.tsx"

const count = (source: string, text: string) => source.split(text).length - 1
const WRITE_HANDLER = /export const (POST|PATCH|PUT|DELETE)\b/g

// Returns what is wrong with a route's source, or an empty list.
export function checkRoute(source: string, rule: RouteRule): string[] {
  const problems: string[] = []
  const handlers = [...source.matchAll(/export const (GET|POST|PATCH|PUT|DELETE)\b/g)].length
  const writes = [...source.matchAll(WRITE_HANDLER)].length

  if (rule.level === "admin" && count(source, "requireAdminApi(") < handlers) problems.push("a handler is missing requireAdminApi()")
  if (rule.level === "user" && count(source, "requireUserApi(") < handlers) problems.push("a handler is missing requireUserApi()")
  if (rule.level === "public" && /requireAdminApi\(|requireUserApi\(/.test(source)) problems.push("is marked public but calls a guard (update the table)")
  if (count(source, "assertSameOrigin(") < writes) problems.push("a write handler is missing assertSameOrigin()")
  if (rule.rateLimited && !source.includes("rateLimit(")) problems.push("lost its rateLimit()")
  if (!rule.rateLimited && source.includes("rateLimit(")) problems.push("is rate limited but the table says not (update the table)")
  return problems
}

export function checkPage(source: string, rule: PageRule): string[] {
  if (rule.level === "admin") return source.includes("requireAdmin(") ? [] : ["is missing requireAdmin()"]
  if (rule.level === "user") return source.includes("requireUser(") ? [] : ["is missing requireUser()"]
  if (rule.level === "guest-only") return source.includes("getSessionUser") && source.includes("redirect(") ? [] : ["no longer redirects a logged-in user"]
  return /require(Admin|User)\(/.test(source) ? ["is marked public but calls a guard (update the table)"] : []
}

function listFiles(root: string, fileName: RegExp): string[] {
  return (readdirSync(root, { recursive: true }) as string[])
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => fileName.test(path.split("/").pop() ?? ""))
    .sort()
}

const appDir = join(process.cwd(), "app")
const read = (path: string) => readFileSync(join(appDir, path), "utf8")

describe("access matrix: every route and page is listed", () => {
  it("API routes in app/api match the table exactly", () => {
    const found = listFiles(join(appDir, "api"), /^route\.ts$/).map((path) => path)
    expect(found).toEqual(Object.keys(ROUTES).sort())
  })

  it("pages match the table exactly", () => {
    const found = listFiles(appDir, /^page\.tsx$/).filter((path) => !path.startsWith("api/"))
    expect(found).toEqual(Object.keys(PAGES).sort())
  })
})

describe("access matrix: the real source still enforces each rule", () => {
  for (const [path, rule] of Object.entries(ROUTES)) {
    it(`api/${path} (${rule.level})`, () => {
      expect(checkRoute(read(`api/${path}`), rule)).toEqual([])
    })
  }
  for (const [path, rule] of Object.entries(PAGES)) {
    it(`${path} (${rule.level})`, () => {
      expect(checkPage(read(path), rule)).toEqual([])
    })
  }
  it(`${ADMIN_LAYOUT} shows the admin chrome only to admins and never redirects`, () => {
    const source = read(ADMIN_LAYOUT)
    expect(source).toContain('role !== "admin"')
    expect(source).not.toMatch(/redirect\(|requireAdmin\(|requireUser\(/)
  })
})

describe("access matrix: the checker catches mistakes (fixtures)", () => {
  const adminRoute = `export const GET = handle(async () => { await requireAdminApi(); return x })
export const POST = handle(async (request) => { assertSameOrigin(request); await requireAdminApi(); rateLimit(request, "k", 1) })`

  it("accepts a correct admin route", () => {
    expect(checkRoute(adminRoute, { level: "admin", rateLimited: true })).toEqual([])
  })
  it("flags a missing admin guard", () => {
    expect(checkRoute(adminRoute.replace("await requireAdminApi(); return x", "return x"), { level: "admin", rateLimited: true })).toContain(
      "a handler is missing requireAdminApi()",
    )
  })
  it("flags a missing Origin check on a write handler", () => {
    expect(checkRoute(adminRoute.replace("assertSameOrigin(request); ", ""), { level: "admin", rateLimited: true })).toContain(
      "a write handler is missing assertSameOrigin()",
    )
  })
  it("flags a lost rate limit and an unlisted one", () => {
    expect(checkRoute(adminRoute.replace(`rateLimit(request, "k", 1)`, ""), { level: "admin", rateLimited: true })).toContain("lost its rateLimit()")
    expect(checkRoute(adminRoute, { level: "admin" })).toContain("is rate limited but the table says not (update the table)")
  })
  it("flags a page without its guard", () => {
    expect(checkPage("export default function P() {}", { level: "admin" })).toEqual(["is missing requireAdmin()"])
    expect(checkPage("export default function P() {}", { level: "user" })).toEqual(["is missing requireUser()"])
  })
})
