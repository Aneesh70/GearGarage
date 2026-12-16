# Access-control audit (step 3.1, S-1)

Scope: every page and API route, who may use it, and whether the server really enforces it. The one-line-per-route table is kept in code, in `lib/access.test.ts`, which fails when a route is added without a decision or when a guard, Origin check or rate limit disappears. Design source: `docs/design/02`.

## Levels

| Level | Behaviour when not met |
| --- | --- |
| Public | none |
| User (cart, checkout, garage, orders, logout) | page: redirect to `/login?next=<path>`; API: 401 |
| Owner (an order) | another user's order or a missing one: 404 (never 403) |
| Admin (`/admin/*`, `/api/admin/*`) | visitor: redirect to login or 401; shopper: 403 page or 403 |
| Guest only (`/login`, `/signup`) | a logged-in user is redirected to `/` |

## Inventory

21 API routes and 18 pages. Every admin page calls `requireAdmin`, every admin route `requireAdminApi`; every private page `requireUser`, every private route `requireUserApi`; every write handler calls `assertSameOrigin` first. The session token holds only the user id and expiry; the role is read from the database on every request.

## Behaviour matrix (local database and live site)

23 pages and 29 API calls, each tried as visitor, Rohan (shopper), Anita (another shopper) and the admin: 205 results compared with the design. Locally: 205 of 205 match; on the live site after the layout fix (read-only, seeded demo logins): 205 of 205 match, and a visitor opening `/admin/orders/5` now returns to that page after logging in as admin. Highlights: visitor 401 or login redirect on everything private (401, not 403); shopper 403 on every admin page and route; another user's order is 404 on `/orders/[id]`, `/checkout/success/[id]` and `/api/orders/[id]` and identical to a missing order; the admin sees any order only under `/admin/orders/[id]`.

## Attack cases (local, destructive allowed)

| Case | Result |
| --- | --- |
| `?next=` with `//host`, `/\host`, `https://host`, `javascript:`, `%2f%2fhost`, a tab, 600 characters | The form always uses `/`; a real same-site path (with query) is kept |
| No cookie, garbage, empty, wrong-secret, `alg: none`, tampered subject, expired (right secret), valid token for a deleted user | All behave as a visitor: 401 on APIs, login redirect on pages |
| Signup with `role: "admin"` in the body | Creates a shopper (the role is fixed server-side) |
| Promote or demote a user in the database | Takes effect on the next request with the same cookie |
| 16 write routes with a foreign Origin, no Origin, `text/plain` and form-encoded bodies | All 400; database unchanged; a forged logout does not log the user out |

## Findings

1. **Fixed (minor):** the admin layout redirected every visitor to `/login?next=/admin`, so after login they landed on the product list instead of the admin page they had asked for. The layout cannot know the requested path; it now draws the sidebar only for admins and never redirects, and each page's own guard sends the visitor to login with the correct `next`. `lib/access.test.ts` checks that the layout does not redirect and that every admin page still has its guard.
2. **Test slips (not app bugs):** my first matrix run sent write calls without a JSON content type (the Origin check returned 400 before the guard, as designed), and guessed two expected codes wrongly (removing an item not in the cart is 404; the garage PATCH needs `{"isActive": true}`).
3. **Live cookie attributes:** `Secure; HttpOnly; SameSite=Lax`, cleared on logout.

## Recommendations (not built, no scope creep)

- Security headers are not set except Vercel's `Strict-Transport-Security`: add `X-Content-Type-Options: nosniff`, a frame-ancestors or `X-Frame-Options` rule and a referrer policy in `next.config.ts`.
- No rate limit on cart, garage, logout and admin reads; the design only requires auth, checkout and the vehicle choice. The in-memory limiter is per instance anyway.
- Sessions are stateless (7 days): logging out clears the cookie but a copied token stays valid until it expires. Acceptable for this project; noting it.
