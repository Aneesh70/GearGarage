# GearGarage Implementation Plan

Source: `GearGarage PRD.md`. Work proceeds in phases, starting with design.

**Working rules**
- One phase per Claude Code prompt: build, test, commit, redeploy, then verify on the live URL in a private window.
- Do not start Tier 2 (stretch) work until the core acceptance checks (T-1 to T-4) pass on the live URL.
- Scan for secrets before every push.

## Phase 0: Design

### Brand and visual system
- [x] Finalise GearGarage logo, name lockup and favicon (concept in `docs/design/01-brand-and-theme.md`; SVG files built in Phase 1)
- [x] Define the automotive theme: dark neutral base with one bright accent; set colour tokens in the Tailwind theme
- [x] Select one font and define a type scale
- [x] Select the icon set and the shadcn/ui components to use (button, input, select, dialog, toast, badge, skeleton, table)

### Information architecture and flows
- [x] Sitemap: `/`, `/products`, `/products/[id]`, `/bundles`, `/login`, `/signup`, `/garage`, `/cart`, `/checkout`, `/orders`, `/orders/[id]`, `/admin/*`, 404, error
- [x] Map the shopper and admin journeys (PRD section 4) to screens
- [x] Define route access levels: public, login required (`/login?next=...`), admin only

### Wireframes (375 px mobile and desktop)
- [x] Header: logo, search, active-vehicle chip and switcher, cart count, account menu
- [x] Homepage with vehicle-first "What do you ride?" hero (type, brand, model, year)
- [x] Catalogue: filters (category, price range, "Fits my vehicle only"), sort, product cards, pagination, empty state
- [x] Product card: image, name, category, price (Rs 1,499 format), fit tag, low-stock badge
- [x] Product page: image, price, stock status, description, compatible vehicles, "does not fit" notice, quantity, AI fit checker, reviews and "Customers say" summary
- [x] Cart: lines, quantity controls, subtotal, fit warnings, installation option, empty state
- [x] Checkout: address form with "Use my location", installation date, fake card/UPI payment with processing and success states, order summary
- [x] Order confirmation, order history and order detail
- [x] My Garage (multiple vehicles, set active)
- [x] Login and signup with inline field errors
- [x] Admin: product list and form (fit multi-select, AI description button), vehicles, bundles, orders with status change, dashboard
- [x] 404 and error pages, loading skeletons, toast patterns

### Data and architecture design
- [x] ER diagram covering the tables in PRD section 7 (reused in the README)
- [x] Prisma schema draft: `product_fits` many-to-many, `price_at_purchase`, unique constraints on cart items and reviews
- [x] List of server routes and actions, with the table each one changes
- [x] Fit logic specification: universal flag OR a `product_fits` row; a bundle fits only if every item fits
- [x] Source for product images and the vehicle list (10+ models, cars and bikes)

### Design review
- [x] Review designs for accessibility (labels, contrast, alt text) and responsiveness
- [x] Write `PLAN.md` and `CLAUDE.md` (stack, folders, schema rules, coding rules)
- [x] Commit `PLAN.md` and `CLAUDE.md` before the first build prompt (only when the user asks)

## Phase 1: Foundation and skeleton deployment

- [x] Initialise git; add `.gitignore` (including `.env`) and `.env.example` (`DATABASE_URL`, `SESSION_SECRET`, `AI_API_KEY`)
- [x] Scaffold Next.js (App Router, TypeScript), Tailwind CSS and shadcn/ui
- [x] Provision Supabase PostgreSQL; configure Prisma and run the first migration
- [x] Create folders: `app/`, `components/`, `lib/` (auth, fit, ai, validation), `prisma/`, `logs/`
- [x] Build the layout shell: header, footer, theme, toast provider
- [x] Deploy the skeleton to Vercel with environment variables; verify the public URL in a private window
- [x] Create the public GitHub repository and push

## Phase 2: Tier 1 MVP

### Data and seed
- [x] Full Prisma schema and migration
- [x] Re-runnable seed script: 10+ vehicles, 30+ products across covers, lights, mats and phone mounts (with fits and universal flags), demo shopper, demo admin, sample reviews
- [x] Verify every product image URL loads

### FR-1 Accounts and roles
- [x] Sign up (name, unique email, password of 6+ characters, bcrypt), log in, log out
- [x] Signed httpOnly cookie session with expiry; role read from `users.role`; new users always `user`
- [x] Generic wrong-password error; `next` redirect handling
- [x] Server helpers `requireUser` and `requireAdmin`

### FR-2 Vehicle profile
- [x] Cascading type, brand, model and year dropdowns fed by `vehicles`
- [x] Save multiple vehicles and mark one active; show it in the header
- [x] "Add your vehicle to see parts that fit" prompt when none is saved

### FR-3 to FR-6 Catalogue
- [x] Product list (active products only) with pagination
- [x] Keyword search, category, price range, sorting and "Fits my vehicle only"; filters kept in the URL; friendly empty state
- [x] Fit logic in `lib/fit`; "Fits your vehicle" tag on cards and product page; "does not fit" notice
- [x] Product page: image, Rs price format, stock status, compatible vehicles, quantity capped at stock

### FR-7 Cart
- [x] Database-backed cart: add (merging existing items), increase, decrease, remove; minimum 1, maximum stock
- [x] Header cart count and live subtotal; logged-out Add to cart redirects to login and returns to the product

### FR-8 Checkout
- [x] Address form with server validation (name, 10-digit phone, address, city, 6-digit pincode)
- [x] Fake card/UPI payment with processing state and `payment_ref`
- [x] Single transaction: confirm cart is not empty, re-read price and stock, create order and items with `price_at_purchase`, reduce stock, clear cart; roll back and name the failing item on error
- [x] Confirmation page showing the order ID

### FR-9 Orders
- [x] Order history and order detail; every query filtered by user ID; another user's order ID returns Not found

### FR-10 Admin
- [x] Admin layout guarded on the server
- [x] Products: add, edit, hide or delete (hide if it has orders), fit multi-select, validation (price above 0, stock 0 or more)
- [x] Vehicles: add brand, model and year
- [x] Orders: list all and change status (Placed, Shipped, Delivered)

### Gate 1: MVP acceptance
- [x] Core acceptance checks T-1 to T-4 pass on the live URL
- [x] Wrong-use checks T-5 to T-11 pass for MVP features
- [x] Secret scan, commit and push

## Phase 3: Tier 2 stretch features

- [x] S-1 Roles and private pages: audit every admin page and API, `/login?next=` redirects, user-scoped order queries (T-7, T-8, T-9)
- [x] S-2 AI fit checker: server route, pre-filled saved vehicle, Yes or No plus one line using only the fit list, friendly fallback (T-13)
- [x] S-3 Reviews and ratings: buyer-only, one per product, average rating and count; AI summary at 3+ reviews, regenerated only when a review is added, labelled "AI-generated from customer reviews" (T-12)
- [x] S-4 Installation booking: Rs 299 option, date picker blocking past dates, `installation_fee` and `install_date` saved and shown in order details
- [x] S-5 Bundles: admin creates bundles priced below the item total, saving displayed, fit tag only if all items fit, adding to cart adds the items
- [x] S-6 Use my location: Geolocation with Nominatim fills city and pincode; denial shows a message and leaves the form editable (T-14)
- [ ] Redeploy and test on the live URL after each feature

## Phase 4: Tier 3 enhancements (in priority order, after Tier 2)

- [x] O-1 Multi-vehicle garage with header switcher
- [x] O-2 Vehicle-first homepage hero
- [x] O-3 Fit warning in cart and checkout
- [x] O-4 Low-stock and out-of-stock states (Add to cart disabled at zero stock)
- [x] O-5 Admin dashboard: revenue, order count, top 5 products, low-stock list
- [x] O-6 AI product description writer in the admin form
- [x] O-7 Coupons (expiry, minimum order, one use per user), wishlist, Notify me (Notify me done in step 4.4; coupons and wishlist in step 4.7)
- [ ] O-8 AI shopping assistant chat (only if time remains)

## Phase 5: Quality

- [ ] Loading skeletons, toasts, empty states, 404 and error pages
- [ ] Responsive review at 375 px; accessibility review; performance check (lists load in about 2 seconds)
- [ ] Run the full test plan (T-1 to T-14) on the live URL in a private window and record Pass or Fail
- [ ] Fix failures and redeploy

## Phase 6: Release

- [ ] `README.md`: live URL, tech stack, database, extras, demo logins, ER diagram, test list (10+ checks with Pass or Fail)
- [ ] Export every Claude Code session with `/export` into `logs/`; remove keys and passwords
- [ ] Repository-wide secret scan (code, history, `logs/`)
- [ ] Re-run the seed script to reset demo data
- [ ] Confirm the public URL, public repository, `CLAUDE.md`, `PLAN.md` and `logs/` are in place
- [ ] Keep one note per phase on decisions made and the work the AI did

## Phase 7: Demo preparation

- [ ] Rehearse the demo walkthrough (PRD section 13)
- [ ] Prepare one prompt that worked and one that failed, with the fix
- [ ] Have ready: live URL in a private window, shopper and admin logins, database viewer, GitHub repository, hosting dashboard
- [ ] Test screen sharing
- [ ] Be able to name every table and which one changes on each action
