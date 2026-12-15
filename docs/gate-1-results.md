# Gate 1 results (step 2.10)

Run on the live URL https://geargarage-omega.vercel.app on 2026-12-16 against production commit `aa32a2f` plus the audit-log commit `e34e499` (no app code changed after the last deploy). Browser checks used fresh headless Edge profiles (no cookies), which stand in for a private window; server checks used scripted requests. Writes used two throwaway shoppers and one throwaway product, all removed afterwards.

| ID | Check | Result | Evidence |
| --- | --- | --- | --- |
| T-1 | Save a Swift, filter to fitting parts | Pass | Rohan (Swift 2022), "Fits my vehicle" on: 12 cards, all with the fit tag; the live ids `[1,2,10,11,13,14,17,24,25,26,27,31]` equal the database's universal plus Swift fit rows exactly |
| T-2 | Open a part that does not fit the saved vehicle | Pass | P06 (Activa only) with the Swift active: no "Fits your vehicle" tag; notice "This part does not fit your Maruti Suzuki Swift 2022"; control P17 shows the tag |
| T-3 | Place an order, check stock | Pass | Throwaway shopper ordered P24 x1: order GG-1013 created, P24 stock 60 to 59 in the database |
| T-4 | Admin adds a product with fits | Pass | Admin created a product fitting only Swift 2022: Swift shopper sees it as `fits` with the tag and in the fit filter; Pulsar shopper sees `no-fit`, no tag, not in the fit filter; a visitor sees `unknown` |
| T-5 | Checkout with an empty cart | Pass | API 409 "Your cart is empty"; `/checkout` page shows "Your cart is empty"; no order created |
| T-6 | Cart quantity above stock | Pass | P05 (stock 3): add 5 gives quantity 3 (capped); setting 9 stays 3 |
| T-7 | Shopper opens `/admin` and calls admin APIs | Pass | Shopper 403 and visitor redirect to login on 7 admin pages; shopper 403 and visitor 401 on 10 admin API calls; order 5 status unchanged, product count unchanged |
| T-8 | Another user's order id | Pass | Anita asking for Rohan's order 5 and for a nonexistent id: identical 404 body and 404 pages; Rohan sees his own (200) |
| T-9 | Logged-out `/cart` or Add to cart | Pass | `/cart` goes to `/login?next=%2Fcart` and returns to `/cart`; Add to cart on `/products/17` goes to `/login?next=%2Fproducts%2F17` and returns to the product |
| T-10 | Sign up with an existing email | Pass | API 409 and browser shows "An account with this email already exists" under the email field (`aria-describedby`); also refused with different letter case; user count unchanged |
| T-11 | Admin form with negative price or stock | Pass | Server 422 for price 0, price -100, stock -4, and an edit to price -1 (price stayed 777); product count unchanged. The browser form blocks the same values before sending, so the server check was made through the API |

T-12, T-13 and T-14 belong to Tier 2 features and are run in their own steps.

Cleanup proof: users 7, products 33, vehicles 14, orders 9, order items 16, cart rows 0, fit rows 71, stock P24 60, P05 3, P17 20 before and after (only the id counters moved on).

## Secret search

- No `.env` file is tracked; `.env` is git-ignored.
- No key, token, database URL with a password or JWT pattern in the tracked files, in any commit of the history, in `docs/`, `logs/`, `AUDIT_LOG.md`, `PLAN.md` or `TODO.md`.
- Every value in `.env` was checked against the tracked files and the full history: none found. None of the server-only names or values appear in the 21 deployed client script files.
- Finding and fix: `.env.example` was not tracked (the `.env*` ignore rule covered it) and its `AI_API_KEY` line held a real-looking value. The value was never committed, never in the history, the bundle or Vercel; it equals the one in `.env`. Fixed by emptying every value in `.env.example` and adding `!.env.example` to `.gitignore`.
