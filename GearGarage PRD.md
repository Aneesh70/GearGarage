# GearGarage PRD

Version 1.0 · Owner: Aneesh

## 1. Overview

GearGarage is an online store for car and bike accessories where every part is matched to the shopper's saved vehicle, so nobody buys a cover or mat that does not fit. It is built from an empty folder with Claude Code.

**Problem.** Accessories are vehicle-specific, and shoppers on generic stores cannot tell whether a part fits their model and year. Wrong buys cause returns and distrust.

**Vision.** The store is organised around "your vehicle": save it once, and the catalogue, tags, filters, cart warnings and AI answers all use it.

**Goals**

1. Pass every core acceptance check on a public URL that opens in a private window.
2. Deliver all 6 stretch features, plus selected product enhancements.
3. Look and feel like a real store, and be easy to demonstrate end to end, with every table, server step and AI use explainable.

**Success measures**

| Measure | Target |
| --- | --- |
| Core acceptance checks passing on the live URL | 4 of 4 |
| Core features working (FR-1 to FR-10) | 10 of 10 |
| Stretch features shipped | 6 of 6 |
| Seed data | 30+ products, 10+ vehicle models |
| README test list | 10+ checks, each Pass or Fail, including wrong-use cases |
| Secrets found in repo or logs | 0 |

## 2. Users and personas

Two roles are stored in the `users.role` column: `user` and `admin`.

| Persona | Role | Goal | Key needs |
| --- | --- | --- | --- |
| Rohan, owns a 2022 Maruti Swift and a Bajaj Pulsar | Shopper (`user`) | Buy parts that fit both vehicles without guessing | Save vehicles once, see a fit tag, filter to fitting parts, trust the AI fit answer, track orders |
| Meera, runs the store catalogue | Admin (`admin`) | Keep products, fits, bundles and orders up to date | Add or edit products with a fit list, see all orders, spot low stock |
| Visitor | Not logged in | Browse before committing | Browse and search freely; login required only for cart, checkout and orders |

## 3. Scope

The build is tiered so the minimum is deployed and safe before any stretch work starts.

**Tier 1: MVP (must ship)**

- Sign up, log in, log out, with roles
- Vehicle profile (type, brand, model, year)
- Product list from the database, search, category and price filters, sorting
- "Fits your vehicle" tag and "fits only" filter
- Product page with compatible vehicles list
- Database-backed cart per user
- Checkout with fake payment, stock drop in one transaction
- Order history and order detail
- Admin: add and edit products with fits, vehicles, view orders

**Tier 2: Stretch features**

- Roles and private pages (server-enforced)
- AI fit checker
- Reviews, ratings and AI "Customers say" summary
- Installation booking (Rs 299 plus date)
- Bundles
- Use my location

**Tier 3: Product enhancements (only after Tier 2, in this order)**

1. Multi-vehicle garage with header switcher
2. Vehicle-first homepage hero
3. Cart and checkout fit warning
4. Low-stock and out-of-stock states
5. Admin dashboard (revenue, orders, top products, low stock)
6. AI product description writer in the admin form
7. Coupons, wishlist, "Notify me"
8. AI shopping assistant chat (last, only if time remains)

**Out of scope**

- Real payments, real shipping or courier tracking
- Email or SMS notifications
- Returns and refunds workflow
- Multi-language support
- Native mobile apps (the site is mobile-responsive instead)

## 4. User journeys

These two journeys also form the basis of the product demo.

**Shopper journey**

1. Lands on the homepage and picks "What do you ride?" (car or bike, brand, model, year).
2. Signs up or logs in; the vehicle is saved to the profile and shown in the header.
3. Browses the catalogue; parts that fit show "Fits your vehicle", others show no tag.
4. Turns on "Fits my vehicle only", filters by category and price, and sorts.
5. Opens a product, reads the compatible vehicles list, and asks the AI "Will this fit my 2022 Swift?".
6. Adds to cart and goes to checkout, where installation (Rs 299 and a date) can be added.
7. Fills the address (optionally with "Use my location"), pays with the fake payment, and sees the confirmation with an order ID.
8. Opens order history, later reviews the product, and sees the AI "Customers say" summary update.

**Admin journey**

1. Logs in as admin and opens the admin panel.
2. Adds a product with price, stock, image, and the vehicles it fits.
3. Confirms it appears in the store immediately with the right fit tags.
4. Creates a bundle at a lower total.
5. Views all orders and moves one from Placed to Shipped to Delivered.
6. Checks the dashboard for low-stock items.

## 5. Functional requirements (core)

Each requirement has an ID so tests, prompts and the README can point back to it.

### FR-1 Accounts and roles

- Sign up with name, email and password; email must be unique; password at least 6 characters; stored as a bcrypt hash.
- Log in and log out using a signed httpOnly cookie session.
- `users.role` is `user` or `admin`; new sign-ups are always `user`.
- Acceptance: duplicate email is rejected; wrong password shows a generic error; logout clears the session.

### FR-2 Vehicle profile (My Garage)

- A user saves a vehicle by choosing type, then brand, then model, then year from dropdowns fed by the `vehicles` table (no free text).
- A user can save more than one vehicle and mark one as active; the active vehicle shows in the header.
- Acceptance: with no vehicle saved, the store shows "Add your vehicle to see parts that fit".

### FR-3 Product catalogue

- Products load from the database; only active products are shown.
- Each product has name, category, price, stock, image, description, a universal flag, and a fits list.
- Seed data: at least 30 products across covers, lights, mats and phone mounts, and at least 10 vehicle models (cars and bikes).
- Acceptance: a product added in admin appears on the store without a redeploy.

### FR-4 Search, filter and sort

- Keyword search on name and description; category filter; price min and max; "Fits my vehicle only" toggle; sort by price low to high, high to low, newest.
- Filters combine and are kept in the URL, so a refresh or shared link keeps them.
- Acceptance: Mats + under Rs 1,500 + fits my vehicle returns only products meeting all three; no matches shows a friendly empty state.

### FR-5 Fit logic and tag

- A product fits the active vehicle if it is flagged universal, or a row links that product and vehicle in `product_fits`.
- A "Fits your vehicle" tag shows on cards and the product page only when it fits; a non-fitting product shows no tag, and its product page shows a "does not fit" notice.
- Acceptance: save a Swift, open an Activa-only part, and no tag appears.

### FR-6 Product page

- Large image, price in rupees (for example Rs 1,499), stock status ("Only 3 left", "Out of stock"), description, full compatible vehicles list, quantity selector capped at stock, Add to cart.

### FR-7 Cart

- Stored in `cart_items` per user, so it survives logout and works on another device.
- Add, increase, decrease, remove; adding an existing item raises its quantity; quantity cannot exceed stock or drop below 1.
- Live subtotal and a cart count in the header; a logged-out visitor who clicks Add to cart goes to login and returns to the product after.
- Items that do not fit the active vehicle show a warning in the cart.

### FR-8 Checkout with fake payment

- Address form with validation (name, phone of 10 digits, address, city, 6-digit pincode), order summary, and a fake card or UPI payment that shows a processing state and then "Payment successful".
- On submit the server, in one database transaction: confirms the cart is not empty, re-reads current prices and stock from the database, creates the order and its items with the price at purchase, reduces stock, and clears the cart.
- If any item lacks stock, nothing is saved and the user sees which item failed.
- Acceptance: after an order, the stock in the database is lower by the ordered quantity; an empty-cart checkout is blocked.

### FR-9 Order history

- List of the user's orders with date, total and status (Placed, Shipped, Delivered) and a detail page per order.
- Every order query is limited to the logged-in user; another user's order ID returns Not found.

### FR-10 Admin panel

- Products: add, edit, hide or delete, with a multi-select for fitting vehicles, plus price, stock, image URL and description; validation rejects price at or below 0 and negative stock.
- Vehicles: add new brand, model and year entries.
- Orders: view all orders and change status.
- Acceptance: a new product appears in the store immediately; a shopper cannot open the admin pages or call admin actions.

## 6. Stretch features

### Core stretch features (all required)

| ID | Feature | Behaviour | Acceptance |
| --- | --- | --- | --- |
| S-1 | Roles and private pages | Every admin page and admin API checks `role = admin` on the server. Cart, checkout and orders need login and redirect to `/login?next=...`. Order queries filter by the logged-in user. | A shopper typing `/admin` is blocked (redirect or 403); changing an order ID in the URL shows Not found. |
| S-2 | AI fit checker | A box on the product page, pre-filled with the saved vehicle. The server sends the product's fit list and the question to the AI, which must answer Yes or No plus one line why, using only the fit list. | "Will this fit a 2022 Swift?" returns a correct yes or no with one reason; a failed AI call shows a friendly fallback. |
| S-3 | Reviews, ratings and AI summary | Logged-in buyers of a product rate 1 to 5 and write a review. The page shows average rating and review count. At 3 or more reviews the AI writes 2 to 3 sentences plus 3 to 4 short tags (for example "Fit: perfect"), labelled "AI-generated from customer reviews". The summary is stored in the database and regenerated only when a new review is added. | Adding a third review creates the summary; adding a fourth updates it; a non-buyer is blocked from reviewing. |
| S-4 | Installation booking | Checkbox "Professional installation Rs 299" plus a date picker that blocks past dates. Shown as its own line in the order total and in order details. | Order total rises by Rs 299 and the chosen date is saved with the order. |
| S-5 | Bundles | Admin creates a bundle (for example cover, mats, mount) with a bundle price lower than the sum of its items. The store shows the saving. A bundle shows "Fits your vehicle" only if every item in it fits. | Admin creates a bundle; shopper sees it with the saving; adding it to cart adds its items. |
| S-6 | Use my location | A button in the address form reads browser location, reverse-geocodes it with OpenStreetMap Nominatim, and fills city and pincode. | Allowing location fills both fields; denying shows a message and leaves the form editable. |

### Product enhancements (build in this order)

| ID | Feature | Why it matters |
| --- | --- | --- |
| O-1 | Multi-vehicle garage with header switcher | Families own a car and a bike; fit tags follow the active vehicle. |
| O-2 | Vehicle-first homepage hero | Puts the business idea in front of every visitor. |
| O-3 | Fit warning in cart and checkout | Prevents wrong buys; shows product thinking. |
| O-4 | Low-stock and out-of-stock states | "Only 2 left" badge; Add to cart disabled at zero stock. |
| O-5 | Admin dashboard | Revenue, order count, top 5 products, low-stock list. |
| O-6 | AI product description writer | Admin clicks Generate to draft a description from name and category. |
| O-7 | Coupons, wishlist, Notify me | Typical real-store features; coupons check expiry, minimum order and one use per user. |
| O-8 | AI shopping assistant chat | Answers like "rain protection for my Pulsar under Rs 2,000" using real products from the database. Last priority. |

## 7. Data model

The database is PostgreSQL, managed through Prisma. The key decision: **fit is a many-to-many table (`product_fits`), not a text column**, so a join answers "does this product fit this vehicle?" and the admin can edit fits cleanly.

| Table | Stores | Main columns | Links to |
| --- | --- | --- | --- |
| `users` | Accounts and roles | id, name, email (unique), password\_hash, role, created\_at | Referenced by most tables |
| `vehicles` | Master list of vehicle models | id, type (car or bike), brand, model, year | `user_vehicles`, `product_fits` |
| `user_vehicles` | Vehicles a user saved | user\_id, vehicle\_id, is\_active | `users`, `vehicles` |
| `products` | Catalogue | id, name, category, price, stock, image\_url, description, is\_universal, is\_active | `product_fits`, `cart_items`, `order_items`, `reviews` |
| `product_fits` | Which product fits which vehicle | product\_id, vehicle\_id | `products`, `vehicles` |
| `cart_items` | Each user's cart | user\_id, product\_id, quantity (unique per user and product) | `users`, `products` |
| `orders` | Placed orders | id, user\_id, subtotal, installation\_fee, discount, total, status, name, phone, address, city, pincode, payment\_ref, install\_date, created\_at | `users`, `order_items` |
| `order_items` | Lines in an order | order\_id, product\_id, quantity, price\_at\_purchase | `orders`, `products` |
| `reviews` | Ratings and text | id, product\_id, user\_id, rating (1 to 5), text, created\_at (one per user and product) | `products`, `users` |
| `review_summaries` | Cached AI summary | product\_id, summary, tags, review\_count\_at\_generation, updated\_at | `products` |
| `bundles` | Bundle header | id, name, bundle\_price, is\_active | `bundle_items` |
| `bundle_items` | Products in a bundle | bundle\_id, product\_id, quantity | `bundles`, `products` |
| `coupons` (enhancement) | Discount codes | code, percent or amount, min\_order, expires\_at, one\_use\_per\_user | `orders` |
| `wishlist_items` (enhancement) | Saved products | user\_id, product\_id | `users`, `products` |
| `notify_requests` (enhancement) | "Notify me" requests for out-of-stock products | user\_id, product\_id | `users`, `products` |
| `cart_bundles` | Bundles added to a cart, so checkout can apply the bundle saving | user\_id, bundle\_id, quantity | `users`, `bundles` |

**Rules baked into the schema**

- Orders store `price_at_purchase`, so later price changes never rewrite history.
- Stock is an integer on `products` and is only reduced inside the checkout transaction.
- Deleting a product that has orders hides it (`is_active = false`) rather than removing the row.
- Seed script creates 10+ vehicles, 30+ products with fits, a demo shopper, a demo admin, and a few sample reviews, and can be re-run to reset demo data.

## 8. Tech stack and architecture

One Next.js project holds both pages and server code, deployed once on Vercel, with PostgreSQL on Supabase and the AI called only from server routes.

| Layer | Choice | Reason |
| --- | --- | --- |
| App | Next.js (App Router) with TypeScript | One project and one deploy; server routes make "browser asks, server checks, table changes" easy to show |
| Styling | Tailwind CSS, optionally shadcn/ui | Fastest route to a store that looks real |
| Database | PostgreSQL on Supabase (Neon as backup) | Relational fit tables, safe transactions, free table viewer for the demo |
| Data access | Prisma | Readable schema file that doubles as the ER diagram; simple seed and migrations |
| Auth | Own code: bcrypt plus signed httpOnly cookie session | Role stays in the `users` table; every step can be explained |
| Hosting | Vercel | Native Next.js support, environment variables in the dashboard, public URL |
| AI | Claude API or Gemini API, server-side only | Strict Yes/No and summary formats; pick whichever key is available |
| Images | Image URLs stored in the database | No upload bugs; Cloudinary only if admin uploads are added later |
| Location | Browser Geolocation with OpenStreetMap Nominatim | Free, no key needed |

**Environment variables** (names only; values live in `.env` locally and in Vercel): `DATABASE_URL`, `DIRECT_URL` (direct connection used for Prisma migrations), `SESSION_SECRET`, `AI_API_KEY`, and optionally `AI_PROVIDER` (`claude` or `gemini`, default `claude`).

**Suggested folders:** `app/` (pages and API routes), `components/`, `lib/` (auth, fit logic, AI helpers, validation), `prisma/` (schema and seed), `logs/`, `PLAN.md`, `CLAUDE.md`, `README.md`.

&#91;embedded content: architecture · browser, server, database, AI\]

The browser only sends requests; the server checks login and role, applies fit logic, runs the checkout transaction, and is the only part that talks to the database and the AI.

## 9. Security, roles and validation

The rule behind every item: **the server decides, never the browser.**

| Area | Requirement |
| --- | --- |
| Passwords | Hashed with bcrypt; never logged or returned by any API. |
| Sessions | Signed token in an httpOnly cookie; expires after a set time; cleared on logout. |
| Admin access | Admin pages and every admin API check `role = admin` on the server; others get a redirect or 403, even when the URL is typed directly. |
| Private pages | Cart, checkout, orders and reviews require login; logged-out visitors go to `/login?next=...`. |
| Order privacy | Order queries always include the logged-in user's ID; another user's order ID returns Not found. |
| Prices and stock | Checkout re-reads price and stock from the database; browser-sent prices are ignored. |
| Input validation | Server-side checks on email, password length, phone (10 digits), pincode (6 digits), price greater than 0, stock 0 or more, rating 1 to 5, quantity within stock. |
| Reviews | Only users who bought the product can review it, once per product. |
| AI calls | API key only in server environment variables; AI is called from server routes; answers are constrained to supplied data (fit list, reviews). |
| Secrets | `.env` in `.gitignore`; `.env.example` lists names only; keys scrubbed from `logs/` before every push; check with a repo-wide search for key, secret and password. |
| Database | Connection string only in hosting environment variables; the app uses Prisma parameterised queries (no string-built SQL). |

## 10. UX, design and non-functional requirements

The store must look and feel like a real one; design and ease of use are key quality criteria.

**Design**

- Brand: GearGarage name and logo, an automotive colour theme (dark neutral with one bright accent), one consistent font.
- Layout built with Tailwind CSS (and shadcn/ui components where useful); product cards with image, name, category, price and fit tag.
- Real product images for all 30+ products, with no broken images.
- Prices shown in Indian format, for example Rs 1,499.

**Usability states**

- Loading skeletons or spinners, toast messages ("Added to cart"), and friendly empty states ("Your cart is empty. Find parts for your Swift").
- Clear form errors next to the field that failed.
- Friendly 404 and error pages.
- Fit status always visible: active vehicle in the header, fit tag on cards and product pages.

**Non-functional**

| Area | Requirement |
| --- | --- |
| Responsive | Usable at phone width (about 375 px) and desktop. |
| Performance | Product list and product page load in about 2 seconds on a normal connection; pagination or limits on long lists. |
| Availability | Deployed on a public URL with no passcode; opens in a private window. |
| Reliability | Checkout is one transaction; a failure leaves stock and cart unchanged. |
| Maintainability | Folder structure and rules documented in CLAUDE.md; schema in one Prisma file. |
| Accessibility | Labels on form fields, readable contrast, alt text on product images. |

## 11. Test plan

These checks run on the live URL in a private window and are copied into the README with the result. T-5 to T-14 are wrong-use cases that confirm the system rejects invalid or unauthorised actions.

| ID | Check | Expected | Result |
| --- | --- | --- | --- |
| T-1 | Save a Swift, filter to fitting parts | Only fitting parts are listed, each with the fit tag | Pass (16 Dec 2026): 12 cards shown, matching the 12 parts that fit in the database, each tagged |
| T-2 | Open a part that does not fit the saved vehicle | No "Fits your vehicle" tag | Pass (16 Dec 2026): SUV cover on a saved Swift has no tag and says it does not fit |
| T-3 | Place an order, then check the product's stock in the database | Stock is lower by the quantity ordered | Pass (16 Dec 2026): ordered 2, stock went from 25 to 23 |
| T-4 | Admin adds a product with fits | It appears in the store with the right tag | Pass (16 Dec 2026): new product with a Swift fit listed with the tag, in the list and on its page |
| T-5 | Checkout with an empty cart | Blocked with a message | Pass (16 Dec 2026): "Your cart is empty", no Pay button; checkout API answers 409 |
| T-6 | Set cart quantity above stock | Blocked or capped at stock | Pass (16 Dec 2026): asked for 99 and then 10 with stock 3; cart stays at 3 |
| T-7 | Shopper opens `/admin` and calls an admin API directly | Redirect or 403 | Pass (16 Dec 2026): shopper gets 403 on admin pages and APIs; logged out API gets 401 |
| T-8 | Change the order ID in the URL to another user's order | Not found | Pass (16 Dec 2026): another user's order gives page and API 404 |
| T-9 | Logged-out visitor opens `/cart` or clicks Add to cart | Sent to the login page, then returned | Pass (16 Dec 2026): both actions go to login and return to the same page |
| T-10 | Sign up with an existing email | Rejected with a clear message | Pass (16 Dec 2026): "this email already exists"; no account added |
| T-11 | Admin form with a negative price or negative stock | Rejected by the server | Pass (16 Dec 2026): form shows both errors; server answers 422; nothing changed |
| T-12 | Non-buyer posts a review | Blocked | Pass (16 Dec 2026): no review button; API answers 403; no review added |
| T-13 | AI call fails (key removed in a test) | Friendly fallback, page still works | Pass (16 Dec 2026): with a blank key on a temporary deploy, fallback shown and page usable |
| T-14 | Deny browser location permission | Message shown, address form still editable | Pass (16 Dec 2026): permission denied message shown; city field still editable |

## 12. Delivery plan

The minimum product is deployed and tested before any stretch work begins. Each phase ends with a gate that must pass on the live URL before the next phase starts.

| Phase | Scope | Exit gate |
| --- | --- | --- |
| 0. Design | Brand, wireframes, ER diagram, schema draft, `PLAN.md` and `CLAUDE.md` | Designs reviewed; plan and conventions committed |
| 1. Foundation | Project scaffold, database, seed skeleton, first deployment | Skeleton live on a public URL |
| 2. MVP (Tier 1) | Accounts, garage, catalogue, fit logic, cart, checkout, orders, admin | Core acceptance checks T-1 to T-4 pass live |
| 3. Stretch (Tier 2) | S-1 to S-6 | Each feature meets its acceptance criterion live |
| 4. Enhancements (Tier 3) | O-1 to O-8 in priority order | Each shipped item tested live |
| 5. Quality | Polish, responsive and accessibility review, full test plan | T-1 to T-14 recorded with results |
| 6. Release | README, session logs, secret scan, seed reset | Release checklist complete |

**Working rules**

1. Write and commit `PLAN.md` and `CLAUDE.md` before the first build prompt, so the commit history shows the plan came first.
2. Give Claude Code one phase per prompt, test the result, then commit.
3. Run `/export` after every session and save it in `logs/`; remove keys before pushing.
4. Redeploy after every phase and test the live URL in a private window.
5. Do not start Tier 2 work until the core acceptance checks pass on the live URL.
6. Keep one note per phase on the decisions made and the work the AI did.

## 13. Release, demo and risks

### Release checklist

- [ ] Live URL is public, needs no passcode, and opens in a private window
- [ ] Public GitHub repository built from an empty folder
- [ ] `CLAUDE.md`: stack, folder structure, schema rules, coding rules
- [ ] `PLAN.md`: build steps in order, committed before the first build prompt
- [ ] `logs/`: every Claude Code session exported with `/export`, with keys and passwords removed
- [ ] `README.md`: live URL, tech stack, database, extras beyond the minimum, demo logins, ER diagram, test list of 10+ checks marked Pass or Fail
- [ ] Secret scan of the repository, its history and `logs/` is clean
- [ ] Demo data reset by re-running the seed script

### Demo walkthrough

| Step | Focus | What to show |
| --- | --- | --- |
| 1 | Introduction | A part only helps if it fits; the store is built around the shopper's vehicle |
| 2 | Shopper | Save vehicle, filter to fitting parts, open a non-fitting part (no tag), AI fit check, add to cart, checkout, then the stock row dropping in the database |
| 3 | Admin | Add a product and see it in the store; dashboard and bundle |
| 4 | Security | Type `/admin` as a shopper; change the order ID in the URL |
| 5 | Under the hood | AI review summary and the `product_fits` table |
| 6 | Build process | `PLAN.md`, `CLAUDE.md`, one prompt that worked and one that failed and how it was fixed |

Before the demo, have ready: the live URL in a private window, shopper and admin logins, the database viewer, the GitHub repository with `CLAUDE.md`, `PLAN.md` and `logs/`, the hosting dashboard, and a tested screen share. Be able to name every table and say which one changes on each action.

### Risks and fallbacks

| Risk | Likelihood | Fallback |
| --- | --- | --- |
| Deployment or database connection fails late | Medium | Deploy a skeleton in Phase 1 and redeploy after every phase |
| AI API quota or key issue | Medium | Cached summaries, friendly fallback text, and a second provider key ready |
| Stretch work consumes core time | High | Do not start Tier 2 until the core acceptance checks pass live |
| Secret leaks into repository or logs | Medium | `.gitignore` from the first commit; scan before every push |
| Broken product images | Medium | Store image URLs from a reliable source and check all 30+ in a browser |
| Team cannot explain AI-written code | Medium | Review each phase's output; keep a one-line explanation per table and per server action |
