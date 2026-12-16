# GearGarage

An online store for car and bike accessories where every part is matched to the shopper's saved vehicle. A part only helps if it fits, so the store is built around that question.

**Live site:** https://geargarage-omega.vercel.app

## Demo logins

| Role | Email | Password |
| --- | --- | --- |
| Shopper | `rohan@example.com` | `Demo@1234` |
| Admin | `meera.admin@example.com` | `Admin@1234` |

This is a demo with made-up data. Payments are simulated and no money moves. Do not enter real card, UPI or personal details.

## What it does

- **Accounts and garage:** sign up, log in, and save a car or bike by type, brand, model and year.
- **Catalogue:** search, filter by category and price, "Fits my vehicle only", and sort. Filters stay in the URL.
- **Fit:** parts that fit the active vehicle carry a "Fits your vehicle" tag. A part fits if it is universal or `product_fits` links it to the vehicle.
- **Cart and checkout:** quantities are capped at stock. The order is created in one database transaction that re-reads prices and stock, and keeps the price paid.
- **Orders:** shoppers see only their own; the admin moves them from Placed to Shipped to Delivered.
- **Admin:** manage products, their fitting vehicles, vehicles and orders.

## Extras beyond the minimum

- Server-side role checks on every admin page and API.
- "Will this fit?" AI check that answers only from the product's fit list; the fit rule overrides a wrong AI answer.
- Reviews by buyers only, with an AI summary from three reviews.
- Installation booking with a date picker.
- Bundles with a saving, tagged as fitting only if every item fits.
- "Use my location" to fill city and pincode (OpenStreetMap Nominatim).
- Several vehicles per shopper with a switcher in the header.
- Vehicle-first home page, and fit warnings in the cart and at checkout.
- Low-stock and out-of-stock states, and "Notify me" requests (nothing is emailed).
- Admin dashboard: revenue, order count, top products and low stock.
- AI product description writer in the admin form.
- Coupons (expiry, minimum order, one use per user) and a wishlist.

AI features show a fallback message when the AI provider is slow or unavailable.

## Tech stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router) with TypeScript in strict mode |
| Styling | Tailwind CSS with shadcn/ui, dark theme |
| Database | PostgreSQL on Supabase, through Prisma 7 with the `pg` adapter |
| Auth | Own code: bcrypt password hashes and a signed httpOnly cookie (JWT) |
| Validation and forms | Zod and React Hook Form |
| AI | Claude or Gemini API, called only from the server |
| Hosting | Vercel |
| Tests | Vitest |

## Database

Sixteen tables, defined in [`prisma/schema.prisma`](prisma/schema.prisma) and created by the migrations. The migration SQL also adds CHECK constraints (for example price above 0, stock 0 or more, rating 1 to 5) and a partial unique index that allows one active vehicle per user. Prices are whole rupees.

```mermaid
erDiagram
    users ||--o{ user_vehicles : saves
    vehicles ||--o{ user_vehicles : "saved as"
    vehicles ||--o{ product_fits : "fits"
    products ||--o{ product_fits : "has fits"
    users ||--o{ cart_items : has
    products ||--o{ cart_items : "in cart"
    users ||--o{ orders : places
    orders ||--|{ order_items : contains
    products ||--o{ order_items : "sold as"
    users ||--o{ reviews : writes
    products ||--o{ reviews : receives
    products ||--o| review_summaries : "has summary"
    bundles ||--|{ bundle_items : contains
    products ||--o{ bundle_items : "part of"
    coupons ||--o{ orders : "applied to"
    users ||--o{ wishlist_items : saves
    products ||--o{ wishlist_items : "saved in"
    users ||--o{ notify_requests : asks
    products ||--o{ notify_requests : "requested for"
    users ||--o{ cart_bundles : adds
    bundles ||--o{ cart_bundles : "added as"

    users {
        int id PK
        string name
        string email UK
        string password_hash
        enum role
        datetime created_at
    }
    vehicles {
        int id PK
        enum type
        string brand
        string model
        int year
    }
    user_vehicles {
        int user_id PK, FK
        int vehicle_id PK, FK
        bool is_active
        datetime created_at
    }
    products {
        int id PK
        string name
        enum category
        int price
        int stock
        string image_url
        string description
        bool is_universal
        bool is_active
        datetime created_at
        datetime updated_at
    }
    product_fits {
        int product_id PK, FK
        int vehicle_id PK, FK
    }
    cart_items {
        int id PK
        int user_id FK
        int product_id FK
        int quantity
    }
    cart_bundles {
        int user_id PK, FK
        int bundle_id PK, FK
        int quantity
    }
    orders {
        int id PK
        int user_id FK
        int subtotal
        int installation_fee
        int discount
        int total
        enum status
        string name
        string phone
        string address
        string city
        string pincode
        string payment_ref
        date install_date
        int coupon_id FK
        datetime created_at
    }
    order_items {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
        int price_at_purchase
    }
    reviews {
        int id PK
        int product_id FK
        int user_id FK
        int rating
        string text
        datetime created_at
    }
    review_summaries {
        int product_id PK, FK
        string summary
        string_list tags
        int review_count_at_generation
        datetime updated_at
    }
    bundles {
        int id PK
        string name
        int bundle_price
        bool is_active
    }
    bundle_items {
        int bundle_id PK, FK
        int product_id PK, FK
        int quantity
    }
    coupons {
        int id PK
        string code UK
        int percent_off
        int amount_off
        int min_order
        datetime expires_at
        bool one_use_per_user
    }
    wishlist_items {
        int user_id PK, FK
        int product_id PK, FK
    }
    notify_requests {
        int user_id PK, FK
        int product_id PK, FK
    }
```

## Test results

The test plan from the PRD, run on the live site on 16 December 2026 by script, in fresh browser profiles. T-3 also read the stock from the database.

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

Also checked:

- 260 unit tests (`npm run test`).
- Layout and accessibility at 320, 375, 768 and 1280 px, with a keyboard-only run from sign-up to order on a local build. No screen reader was tried.

## Run it locally

You need Node.js 20.19 or later (or 22.12 or later, or 24 or later) and a PostgreSQL database.

1. Copy `.env.example` to `.env` and fill it in:

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Connection used by the app (pooled on Supabase) |
| `DIRECT_URL` | Non-pooled connection used by the Prisma CLI and the seed |
| `SESSION_SECRET` | Random string of at least 32 characters |
| `AI_API_KEY` | Key for the AI provider; without it the AI features show their fallback |
| `AI_PROVIDER` | Optional: `claude` (default) or `gemini` |

2. Install and start:

```bash
npm install
npm run db:migrate   # create the tables
npm run seed         # WARNING: deletes all data, then loads the demo data
npm run dev          # http://localhost:3000
```

Checks: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.

## Project documents

- [`PLAN.md`](PLAN.md): build steps in order, with a note on each
- [`CLAUDE.md`](CLAUDE.md): stack, folder structure, schema and coding rules
- [`AUDIT_LOG.md`](AUDIT_LOG.md): every decision and change
- [`docs/design/`](docs/design): design files
- [`docs/image-credits.md`](docs/image-credits.md): product image sources
- [`logs/`](logs): exported Claude Code sessions
