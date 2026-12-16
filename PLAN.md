# PLAN.md

Build plan for GearGarage, in order. Each step is one Claude Code prompt: build it, test it, then stop for approval. Read `CLAUDE.md` first; design files are in `docs/design/`.

Phase 0 (design) is complete when this file and `CLAUDE.md` are committed. Phases 1 to 7 follow.

## How to use this plan

- Give Claude Code one step at a time, using the "Prompt" column as the request.
- After each step: run the checks, update `AUDIT_LOG.md`, tick `TODO.md` after your approval, commit, redeploy (from Phase 1 on) and test the live URL in a private window.
- Do not start Phase 3 until the Gate 1 checks pass on the live URL. Do not start Phase 4 until Phase 3 is done.

## Phase 1: Foundation and skeleton deployment

| Step | Prompt | Reads | Done when | Commit message |
| --- | --- | --- | --- | --- |
| 1.1 | Create the Next.js (App Router, TypeScript strict), Tailwind and shadcn/ui project in this folder without touching the docs. Add `.gitignore` (with `.env`), `.env.example`, scripts from `CLAUDE.md`, ESLint and typecheck. | CLAUDE.md | `npm run dev`, `lint`, `typecheck`, `build` work | Scaffold Next.js project |
| 1.2 | Add the theme tokens, Inter font, `lang`, skip link, header, footer, toast provider, 404, 403 and error pages as in the brand and wireframe files. Header shows placeholder items only. | 01, 03 | Shell renders at 375 px and desktop; contrast tokens match `01` | Add layout shell and theme |
| 1.3 | Add Prisma with the schema from `04`, the first migration with the raw-SQL constraints, and the single Prisma client in `lib/db.ts`. Connect to Supabase using `DATABASE_URL` and `DIRECT_URL`. | 04 | Migration applies; tables visible in the Supabase viewer; CHECK constraints reject bad rows | Add database schema and migration |
| 1.4 | Deploy the skeleton to Vercel with environment variables set in the dashboard. | CLAUDE.md | Public URL opens in a private window without a passcode | Deploy skeleton |
| 1.5 | Create the public GitHub repository and push (only when told). Confirm no secrets are tracked. | CLAUDE.md | Repo public; secret search clean | Initial push |

Phase notes:
- 1.1 to 1.3 done. Decisions: `git init` inside the project folder; Next.js 16 with `cacheComponents` and `partialPrefetching` off; Prisma 7 (connection URLs live in `prisma.config.ts` and `lib/db.ts`, not the schema); `DATABASE_URL` is the Supabase transaction pooler and `DIRECT_URL` the session pooler (the direct host is IPv6-only on the free plan); Supabase region eu-west-1.
- What the AI did: scaffolded the app and shell, wrote the schema, migration and database client, tested the CHECK constraints on a local Docker database and on Supabase. The user created the Supabase project and reset the database password themselves; no account credentials were shared.

## Phase 2: Tier 1 MVP

| Step | Prompt | Reads | Done when (checks) | Commit message |
| --- | --- | --- | --- | --- |
| 2.1 | Collect and add product images under `public/products/`, add `docs/image-credits.md`, write `prisma/seed.ts` per the seed plan (vehicles, 33 products with fits, bundles, users, orders, reviews, coupons, cached summaries) with the 8 self-checks and the production guard. | 06, 04 | `npm run seed` runs twice with the same result; all images resolve | Add seed data and images |
| 2.2 | Build accounts: signup, login, logout, session cookie, guards, `next` handling, origin check, rate limit. | 05 s2, 03 s11 | T-10; wrong password shows the generic error; logout clears the cookie | Add authentication |
| 2.3 | Build the vehicle chooser (home hero and garage page), garage routes, `gg_vehicle` cookie merge, header chip and switcher. | 02, 03 s1, s2, s10, 05 | Dropdowns cascade from the database; active vehicle shows in the header | Add garage and vehicle chooser |
| 2.4 | Build `lib/fit.ts` with Vitest tests, then the catalogue page with search, category, price, sort, "Fits my vehicle only", URL-kept filters, pagination, product cards, empty and loading states. | 05 s7, 03 s3 | T-1, T-2; Mats + under Rs 1,500 + fits my vehicle returns only matches | Add catalogue and fit logic |
| 2.5 | Build the product page: image, price, stock states, compatible vehicles, fit tag or "does not fit" notice, quantity capped at stock. | 03 s4, 01 | FR-6 visible on a fitting and a non-fitting product | Add product page |
| 2.6 | Build the cart: routes, page, quantity rules, header count, logged-out redirect and return, fit warnings. | 03 s6, 05 | T-6, T-9; cart survives logout | Add cart |
| 2.7 | Build `lib/pricing.ts` with Vitest tests and checkout: address validation, fake payment UI, the single transaction, confirmation page. Installation and bundles are added later; leave their hooks. | 05 s6, 03 s7, s8 | T-3, T-5; a failed stock check saves nothing | Add checkout and orders |
| 2.8 | Build order history and detail with owner-only queries. | 03 s9, 05 | T-8 | Add order history |
| 2.9 | Build the admin area: guard, product list and form with fit multi-select and helpers, vehicles, orders with status change. | 03 s12, 05 admin | T-4, T-7, T-11 | Add admin panel |
| 2.10 | Gate 1: run T-1 to T-11 on the live URL; fix failures; run the secret search. | PRD s11 | Core acceptance checks T-1 to T-4 pass live | Gate 1 fixes |

Phase notes:
- 2.1 done. Decisions: the seed builds its own Prisma client on `DIRECT_URL` (exception to the lib/db.ts rule); bcryptjs instead of native bcrypt; `npm run seed` runs `tsx` directly so `--reset` passes through; two extra buyers (Karan, Divya) so every review has an order; 15 products use real Wikimedia Commons photos and 18 use generated placeholders because Commons had no usable free photos of those product types.
- What the AI did: searched Commons (the search service was rate limited, so it switched to category listings), viewed every candidate and kept only matching photos, resized to 800x600 JPEG, wrote the seed data and script with the 8 self-checks, ran it on the local Docker database and on Supabase, and checked repeatability and failure behaviour.
- 2.7 done and approved, deployed and checked on the live URL. Decisions: one transaction per docs/design/05 section 6 (lines locked in product-id order, every shortage collected, guarded stock update, cart cleared); installation, bundle saving, coupons and location are hooks only; the payment method lives in `payment_ref`, card and UPI details never leave the browser; 10 checkouts per minute per IP. AI did: transaction, validation, pages, tests. Owner to explain: why the stock update is guarded, why losers of a race lose nothing, and why the server ignores any price or total sent by the browser.
- 2.8 done and approved, deployed and checked on the live URL. Decisions: read-only step; every order query filters by the session user id and a foreign order looks identical to a missing one (T-8); detail prices come from `price_at_purchase`; no review buttons until S-3. AI did: readers, routes, list and detail pages, badge, stepper, date helpers, tests. Owner to explain: why the query is `findFirst({ id, userId })` and not a lookup by id then an owner check, and why that answers 404 rather than 403.
- 2.9 done and approved, deployed and checked on the live URL. Decisions: server-guarded admin layout plus a guard in every page and API route; products, vehicles and orders only (bundles, dashboard, coupons later); order status forward one step with a guarded update; delete hides a product that has orders; fit rows replaced in one transaction; external image URLs render unoptimised. AI did: admin data layer, 10 routes, pages, form, picker, tests. Owner to explain: why every page and route re-checks the role, why a product with orders is hidden not deleted, and why the status update is guarded by the status that was read.
- 2.10 Gate 1 run on the live URL: T-1 to T-11 all pass (results in `docs/gate-1-results.md`); throwaway data removed and counts equal the baseline; secret search clean, one fix (`.env.example` was untracked and held a value). Decisions: fresh headless profiles stand in for a private window; T-12 to T-14 wait for Tier 2. AI did: the check scripts, cleanup, secret search. Owner to explain: why fit is computed only in `lib/fit.ts`, and why the server (not the form) is what rejects bad prices and stock.
- 3.1 S-1 audit done and approved, deployed and checked on the live URL. Decisions: a static access-matrix test keeps every page and route listed with its guard; behaviour matrix and attack cases show the rules hold; one fix (admin layout no longer redirects, so the page guard gives the right `?next=`); security headers and more rate limits recommended, not built. AI did: tests, matrix and attack scripts, the fix. Owner to explain: why the role is read from the database and not the token, and why another user's order is a 404 and not a 403.
- 3.2 S-2 AI fit checker built and checked locally with the real Gemini key, awaiting approval and deploy. Decisions: Gemini via plain `fetch` in `lib/ai/provider.ts` (Claude path written, not run live); the question goes to the model as data, never as instructions; the model's reply must match a strict shape; the fit rule in `lib/fit.ts` overrides a wrong answer when the vehicle is known; any failure shows a friendly message (T-13). AI did: provider wrapper, fit-check logic, vehicle recognition, route, UI, 25 tests. Owner to explain: why user text is passed as data, why the reply is validated, and why the fit rule wins over the AI.
- 3.3 S-3 reviews and AI summary built and checked locally with the real Gemini key, awaiting approval and deploy. Decisions: only buyers can review (checked on the server, T-12 gives 403); the review is saved before the AI call so a failure never loses it; the summary is stored and regenerated only when a review is added, never on page view; review text goes to the model as data and the reply must match a strict shape. AI did: validation, data layer, summary logic, route, dialog, stars, review form, reviews section, 21 tests. Owner to explain: why the review is committed before the AI call, why summaries are cached instead of generated per view, and how the buyer check works.
- 3.4 S-4 installation booking built and checked locally, awaiting approval and deploy. Decisions: the browser sends only the choice and the date, the server applies the fixed Rs 299 fee and ignores any fee or total sent; "today" is the Indian day (`todayInKolkata`), so a UTC server is still right around midnight; date window is today to 90 days ahead; one shared validation function for form and route. AI did: date rules, `placeOrder` change, installation section, live summary context, success page line, 12 tests. Owner to explain: why the server sets the fee, why "today" needs the Asia/Kolkata rule, and why the date is stored as a plain date.
- 3.5 S-5 bundles built and checked locally, awaiting approval and deploy. Decisions: Option A (cart keeps item rows, `cart_bundles` remembers bundles); the saving is never stored but re-checked by one pure function used by the cart, the checkout summary and `placeOrder`, which stores it as `orders.discount`; only complete sets count and two bundles cannot share a unit; admin price must be below the item total computed by the server. AI did: pricing function, validation, bundle data layer, 5 routes, shopper and admin pages, 31 tests. Owner to explain: why the saving is recomputed instead of stored in the cart, what happens when a shopper removes one item of a bundle, and why the server computes the item total.
- 3.6 S-6 use my location built and checked locally, awaiting approval and deploy. Decisions: browser reads the position, our server proxy (`/api/geocode`, logged-in only) asks OpenStreetMap Nominatim and returns only city and pincode; Nominatim rules kept in code (generic User-Agent, 1.1 s spacing, 10 minute cache on rounded coordinates, 5 s timeout, 6 a minute per IP); coordinates are never stored or logged; any failure or denial leaves the form editable with a plain message (T-14). AI did: validation, parser and queue with tests, the route, the button and the form wiring. Owner to explain: why the proxy exists, why calls are spaced and cached, and what happens when permission is denied.
- 2.6 done and approved, deployed and checked on the live URL. Decisions: the cart is database-backed (survives logout); above-stock quantities are capped and reported, below 1 is rejected; unavailable lines stay visible but leave the subtotal and block checkout; the subtotal goes through `lib/pricing.ts` from the start; bundles, coupons and installation wait for later steps. AI did: routes, cart logic, page, header count. Owner to explain: why the server caps the quantity even though the buttons do, and why every cart query filters by the session user.
- 2.5 done and approved, deployed and checked on the live URL. Decisions: fit state on the page comes from `lib/fit.ts` like the cards; reviews, AI box, wishlist and Notify me wait for their own steps; Add to cart redirects visitors to login and shows a notice for shoppers until 2.6; no loading skeleton on the product page so a missing product returns a real 404 (the catalogue moved into a route group for that). AI did: page, API, stepper, tests. Owner to explain: why hidden products return 404, how the fit notice is chosen, and why quantity is capped in the browser and must be checked again on the server in 2.6.
- 2.4 done and approved, deployed and checked on the live URL. Decisions: `lib/fit.ts` is pure except `getFitSet` (one query per page), and `fitState` takes ids so it is testable without a database; filters are a plain GET form so the URL holds all state; no cart button on cards until 2.6; cards link to `/products/[id]`, which is a 404 until 2.5; `@types/node` raised to 22 because Vitest 5 needs it. AI did: fit logic, tests, query, page and components. Owner to explain: why fit is decided in one file, why one fit-set query tags the whole page, and how the URL carries the filters.
- 2.3 done and approved, deployed and checked on the live URL. Decisions: `user_vehicles` gets a `created_at` column (migration `20261215120000_user_vehicle_created_at`) so the garage keeps its order and removing the active vehicle promotes the most recently added one; the visitor cookie vehicle becomes the active vehicle on signup or login; the hero stays on the home page until the catalogue exists (2.4); native selects for the cascade; removal is immediate. AI did: migration, routes, chooser, switcher, tests. Owner to explain: the cascade endpoint, why PATCH deactivates others first (one-active partial unique index), and why the cookie is untrusted and re-checked.
- 2.2 done and approved, deployed and checked on the live URL. Decisions: forms call the route handlers with React Hook Form and `fetch`; the session is a signed JWT holding only the user id, with the user and role re-read from the database on every request; the `gg_vehicle` merge moves to step 2.3; sessions are stateless, so logout clears the cookie but a copied token lives until it expires.
- What the AI did: wrote the shared error, origin and rate-limit helpers, the auth core and four route handlers, the forms, pages, header and menus; tested every path by script and in a headless browser at 375 px and desktop; found and fixed a menu crash that the first checks missed; verified on the local database and on Supabase.

## Phase 3: Tier 2 stretch features (after Gate 1)

| Step | Prompt | Reads | Done when | Commit message |
| --- | --- | --- | --- | --- |
| 3.1 | S-1: audit every admin page and API, private pages, `next` redirects; add tests by hand. | 02, 05 | T-7, T-8, T-9 | Audit access control |
| 3.2 | S-2: AI fit checker (`lib/ai`, `/api/ai/fit-check`, product page box, fallback, server override). | 05 s9 | T-13; "Will this fit a 2022 Swift?" answers correctly | Add AI fit checker |
| 3.3 | S-3: reviews, rating summary, buyer check, AI summary at 3 or more reviews, labelled and cached. | 05 s8, s9 | T-12; third review creates the summary, fourth updates it | Add reviews and AI summary |
| 3.4 | S-4: installation option and date picker at checkout, fee line, saved date, shown in order details; compute "today" in `Asia/Kolkata`. | 05 s6, 03 s7 | Total rises by Rs 299; date saved | Add installation booking |
| 3.5 | S-5: admin bundles, bundles page, add to cart with `cart_bundles`, saving applied in checkout. | 04 s8, 05 | Admin creates bundle; saving shown; items added | Add bundles |
| 3.6 | S-6: Use my location with the geocode proxy and denial handling. | 05 s10 | T-14; allow fills city and pincode | Add use my location |

Phase notes:

## Phase 4: Tier 3 enhancements (in this order, after Phase 3)

| Step | Enhancement | Done when |
| --- | --- | --- |
| 4.1 | O-1 Multi-vehicle garage and header switcher (verify and polish) | Switching the active vehicle changes tags and filters |
| 4.2 | O-2 Vehicle-first homepage hero (polish) | Visitor choice persists through signup |
| 4.3 | O-3 Fit warning in cart and checkout | Non-fitting line shows the warning |
| 4.4 | O-4 Low-stock and out-of-stock states, Notify me | Add to cart disabled at zero stock |
| 4.5 | O-5 Admin dashboard | Revenue, orders, top 5 and low-stock list correct against the seed |
| 4.6 | O-6 AI description writer in the admin form | Draft appears; failure message works |
| 4.7 | O-7 Coupons and wishlist | Expiry, minimum order and one-use rules enforced |
| 4.8 | O-8 AI shopping assistant (only if time remains) | Replies use only real products |

Phase notes:
- 4.1 O-1 multi-vehicle garage and switcher verified and polished locally, awaiting approval and deploy. Decisions: the feature existed from step 2.3, so the checks came first and only real faults were fixed. Found and fixed: a 6 px sideways scroll at 320 px on the catalogue when a filter is active (the sort row could not shrink). Polish: no double request while a switch is in flight; menu items spoken as "Car: ..." or "Bike: ...". Added 6 unit tests for switching and removing. AI did: the API, data, browser and keyboard checks and the fixes. Owner to explain: why switching turns the others off first (one active vehicle per user, enforced by the database), and what happens to the active vehicle when it is removed. Deployed and checked live. One more defect found only on the live check and fixed: the switcher menu stayed open after a pick (needed `closeOnClick`), so a second switch needed two clicks.
- 4.2 O-2 vehicle-first homepage done and approved, deployed and checked on the live URL. Decisions: the hero and the visitor-cookie merge already existed, so persistence was verified first (all rules held), then the homepage got the three wireframe sections it lacked (categories, bundles, "fits your vehicle"). Found and fixed: a 693 px wide page on phones (hidden text escaping the scroll row), a logged-in hero choice that was not made active, and a header chip that stayed stale after a hero choice. Added 9 tests for the merge. AI did: the sections, the fixes and the checks. Owner to explain: how a visitor's choice survives signup (cookie, then `mergeVisitorVehicle`), and why the cookie is never trusted without checking the vehicles table.
- 4.3 O-3 fit warning done and approved, deployed and checked on the live URL. Decisions: a warning, not a block; checkout now shows the same banner as the cart outside the collapsed summary (on phones it showed nothing before), names the items and marks their summary lines; one helper and one banner component. Also fixed: long names hid the quantity in the checkout summary. AI did: the helper with 3 tests, the banner, the wiring and the checks. Owner to explain: who decides fit (`lib/fit.ts`) and why checkout is not blocked.
- 4.4 O-4 stock states and "Notify me" done and approved, deployed and checked on the live URL. Decisions: the user chose to build "Notify me" here (the PRD and TODO list it under O-7); requests are only stored, no email; the badges and disabled button existed. Found and fixed: stock dropping under a cart left a dead end (capped number shown, order refused, buttons disabled); now the line says so, offers "Set to N" and checkout waits. AI did: the route, button, fix, tests and checks. Owner to explain: why stock is checked again at checkout and what `notify_requests` stores.
- 4.5 O-5 admin dashboard done and approved, deployed and checked on the live URL. Decisions: revenue is the sum of all order totals; low stock is 5 units or fewer including 0; top 5 by units, ties by money then id; computed only on the server; `/admin` opens the dashboard. Every number matched its own SQL query, before and after an order and a stock change. AI did: the data layer with tests, the API and page, the checks. Owner to explain: what each number counts and why hidden products stay in the top 5.
- 4.6 O-6 AI description writer done and approved, deployed and checked on the live URL. Decisions: only name and category are sent; the prompt forbids invented facts; the draft is never saved by itself; Undo restores replaced text; failure shows the design message. Drafts appeared and the failure message worked with the key blanked. AI did: the prompt, route, button, tests and checks. Owner to explain: why the reply is validated and why the admin must still save.
- 4.7 O-7 coupons and wishlist done and approved, deployed and checked on the live URL. Decisions: percent of the subtotal rounded down; installation not discounted; one use is judged from past orders, inside the checkout transaction with the user row locked; a failed coupon refuses the order; admins add and edit coupons but never delete them. AI did: the rules, routes, screens, tests and checks. Owner to explain: what `coupons` and `wishlist_items` store and why the server ignores amounts from the browser.
- 5.1 states review done and approved, deployed and checked on the live URL. Decisions: skeletons sit behind Suspense inside each page so 404, 403 and redirects keep their status codes; error pages retry from the server; the header survives a database outage. AI did: the review, skeletons, spinners, two fixes and checks. Owner to explain: why there is no `loading.tsx` on pages that can answer 404.
- 5.2 responsive and accessibility pass: done and approved, deployed and checked on the live URL. Decisions: links and buttons at least 44 px; admin order rows stack until 1024 px; the sweep tool is not added to the app. AI did: the sweep, fixes and keyboard run. Owner to explain: how keyboard users move through checkout.
- 5.3 test plan T-1 to T-14 run on the live URL, all Pass, approved. Decisions: results recorded in the PRD test table; test data removed row by row; T-13 used a one-off deploy without the AI key. AI did: the test scripts, run and cleanup. Owner to explain: how each of T-3, T-7, T-8 and T-11 is enforced on the server. Noted: live AI calls sometimes time out and show the fallback.
- 5.4 fixes: none needed, all 14 tests passed in 5.3.
- 6.1 README written and approved. Decisions: demo logins published as the release checklist asks; only built features listed; diagram generated from the schema. AI did: the draft and checks. Owner to explain: the ER diagram.
- 6.2 session logs written to `logs/` and approved. Decisions: built from the saved records, not `/export`; command output left out; secrets and personal details removed. AI did: the conversion and checks. Owner to explain: why secrets never go in the repository.
- 6.3 secret scan of repository, history and `logs/`: no matches. AI did: the scan. Owner to explain: why `.env` is git-ignored and only `.env.example` is committed.
- 6.4 live demo data reset with the seed. The demo admin login stays until after the demo, then is rotated or removed. Owner to explain: why the seed is safe to run again and what it deletes.

## Phase 5: Quality

| Step | Prompt | Done when |
| --- | --- | --- |
| 5.1 | Review loading, empty and error states, toasts, 404, 403 and error pages. | All states in `03` exist |
| 5.2 | Responsive pass at 320, 375, 768 and desktop; accessibility pass against the rules in `CLAUDE.md`. | No horizontal scroll; keyboard-only run through shop and checkout works |
| 5.3 | Run the full test plan T-1 to T-14 on the live URL in a private window and record Pass or Fail. | Results table complete |
| 5.4 | Fix failures; redeploy; repeat failed checks. | All pass |

## Phase 6: Release

| Step | Prompt | Done when |
| --- | --- | --- |
| 6.1 | Write `README.md`: live URL, stack, database, extras beyond the minimum, demo logins, ER diagram, test list with results. | README matches the release checklist in PRD section 13 |
| 6.2 | Export all session logs with `/export` into `logs/` and remove keys and passwords. | Logs present and clean |
| 6.3 | Secret scan of the repository, its history and `logs/`. | No matches |
| 6.4 | Re-run the seed on the live database; rotate or remove the demo admin login after the demo. | Demo data reset |
| 6.5 | Confirm public URL, public repo, `CLAUDE.md`, `PLAN.md`, `logs/`. | Checklist complete |

## Phase 7: Demo preparation

| Step | Task |
| --- | --- |
| 7.1 | Rehearse the demo walkthrough in PRD section 13 |
| 7.2 | Pick one prompt that worked and one that failed, with the fix |
| 7.3 | Prepare the live URL (private window), shopper and admin logins, database viewer, repository, hosting dashboard |
| 7.4 | Test screen sharing |
| 7.5 | Be able to name every table and which one changes on each action (see `04` section 5) |

## Risks to watch while building

| Risk | Response |
| --- | --- |
| Deployment or database failure late | Deploy in step 1.4 and redeploy after every phase |
| AI quota or key trouble | Cached summaries are seeded; friendly fallbacks; second provider key ready |
| Stretch work eats core time | Gate 1 before Phase 3 |
| Secret leak | `.gitignore` from the first commit; search before every push |
| Broken images | The seed checks every image |
| Cannot explain AI-written code | One-line explanation per table and per server action, kept in the phase notes |
