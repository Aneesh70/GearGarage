# 02 Sitemap and access

Status: draft for review. Covers PRD sections 2, 4 and 9 (S-1, FR-1, FR-9, FR-10) and the Phase 0 information-architecture tasks in `TODO.md`.

## 1. Access levels

| Level | Who | Behaviour when not met |
| --- | --- | --- |
| Public | Anyone, logged in or not | n/a |
| User | Logged in with role `user` or `admin` | Redirect to `/login?next=<original path>` |
| Admin | Logged in with role `admin` | Logged out: redirect to `/login?next=...`. Logged in as `user`: 403 page ("You do not have access to this page") |
| Owner | User who owns the record (orders) | Another user's record returns the 404 page, never 403, so the existence of the record is not revealed |

Rules
- The server decides. Every page and every API route checks access itself; hiding a link in the UI is never the protection.
- `next` accepts only a relative path that starts with `/` (never `//` or a full URL), to prevent open redirects.
- After login or signup, the user returns to `next`, or to `/` when absent.
- Admin pages and `/api/admin/*` use one shared `requireAdmin` check. Shopper-facing private pages use `requireUser`.
- Order queries always include the logged-in user's id (FR-9, T-8).

## 2. Sitemap

### Public pages

| Route | Screen | Notes |
| --- | --- | --- |
| `/` | Homepage | Vehicle-first "What do you ride?" hero (O-2), featured categories, featured bundles |
| `/products` | Catalogue | Search, category, price, sort, "Fits my vehicle only"; all filters live in the URL query (FR-4) |
| `/products/[id]` | Product page | Fit tag or "does not fit" notice, compatible vehicles, AI fit checker (S-2), reviews and summary (S-3), Add to cart |
| `/bundles` | Bundles list | Shows saving and fit tag per bundle (S-5) |
| `/login` | Log in | Accepts `next` |
| `/signup` | Sign up | Accepts `next`; new accounts are always role `user` |
| `/not-found` | 404 page | Used for missing pages and for other users' orders |
| `/error` | Error page | Friendly fallback for server errors |

The vehicle chooser on the homepage works for visitors too. A visitor's choice is held in a cookie until they sign up or log in, then saved to `user_vehicles`.

### Login-required pages (role `user` or `admin`)

| Route | Screen | Notes |
| --- | --- | --- |
| `/garage` | My Garage | Add, remove, switch active vehicle (FR-2, O-1) |
| `/cart` | Cart | Lines, quantity controls, subtotal, fit warnings (FR-7, O-3) |
| `/checkout` | Checkout | Address, optional location fill (S-6), installation (S-4), fake payment (FR-8) |
| `/checkout/success/[orderId]` | Order confirmation | Owner only |
| `/orders` | Order history | Only the logged-in user's orders (FR-9) |
| `/orders/[id]` | Order detail | Owner only; others get 404 |
| `/wishlist` | Wishlist | Enhancement O-7 |

Reviews are submitted from the product page and need login plus a prior purchase (S-3, T-12). Add to cart from a logged-out state goes to `/login?next=/products/[id]` (T-9).

### Admin pages (role `admin`)

| Route | Screen | Notes |
| --- | --- | --- |
| `/admin` | Admin home | Redirects to `/admin/dashboard` (or product list until O-5 ships) |
| `/admin/dashboard` | Dashboard | Revenue, order count, top 5 products, low stock (O-5) |
| `/admin/products` | Product list | Search, hide or delete, low-stock marker |
| `/admin/products/new` | Add product | Fit multi-select, AI description button (O-6) |
| `/admin/products/[id]` | Edit product | Same form, prefilled |
| `/admin/vehicles` | Vehicles | Add brand, model and year (FR-10) |
| `/admin/bundles` | Bundles | Create and edit with bundle price (S-5) |
| `/admin/orders` | All orders | Filter by status |
| `/admin/orders/[id]` | Order detail | Change status Placed, Shipped, Delivered |
| `/admin/coupons` | Coupons | Enhancement O-7 |

### Server routes (access only; the full list and tables changed come in task 5)

| Group | Pattern | Access |
| --- | --- | --- |
| Auth | `/api/auth/*` | Public (signup, login, logout) |
| Catalogue reads | `/api/products*`, `/api/vehicles*` | Public |
| Cart, garage, checkout, orders, reviews, wishlist | `/api/cart*`, `/api/garage*`, `/api/checkout`, `/api/orders*`, `/api/reviews*`, `/api/wishlist*` | User; record-level owner check where applicable |
| AI fit check, review summary, assistant | `/api/ai/*` | Fit check public (rate limited); summary generated server-side on review save; assistant public (rate limited) |
| Admin | `/api/admin/*` | Admin; returns 401 when logged out, 403 for a shopper |

API responses use 401 (not logged in), 403 (wrong role), 404 (not found or not yours), 422 (validation failed).

## 3. Access matrix

| Page group | Visitor | User | Admin |
| --- | --- | --- | --- |
| Home, catalogue, product, bundles | Yes | Yes | Yes |
| Login, signup | Yes | Redirected to `/` | Redirected to `/` |
| Garage, cart, checkout, wishlist | Redirect to login | Yes | Yes |
| Own orders | Redirect to login | Yes | Yes |
| Another user's order | Redirect to login | 404 | 404 on `/orders/[id]`; visible on `/admin/orders/[id]` |
| `/admin/*` and `/api/admin/*` | Redirect to login (API: 401) | 403 | Yes |

## 4. Shopper journey mapped to screens

| Step (PRD section 4) | Route | Tables touched |
| --- | --- | --- |
| 1. Picks "What do you ride?" | `/` | none (cookie for a visitor) |
| 2. Signs up or logs in; vehicle saved and shown in header | `/signup`, `/login` | `users`, `user_vehicles` |
| 3. Browses; fit tags appear | `/products` | reads `products`, `product_fits`, `user_vehicles` |
| 4. Turns on "Fits my vehicle only", filters, sorts | `/products?fit=1&category=...&min=...&max=...&sort=...` | reads only |
| 5. Opens a product, asks the AI | `/products/[id]` | reads `products`, `product_fits`, `vehicles` |
| 6. Adds to cart, adds installation | `/cart` | `cart_items` |
| 7. Fills address, pays, sees confirmation | `/checkout`, `/checkout/success/[orderId]` | `orders`, `order_items`, `products` (stock), `cart_items` |
| 8. Order history, later reviews | `/orders`, `/orders/[id]`, `/products/[id]` | reads `orders`; writes `reviews`, `review_summaries` |

## 5. Admin journey mapped to screens

| Step (PRD section 4) | Route | Tables touched |
| --- | --- | --- |
| 1. Logs in and opens the admin panel | `/login`, `/admin` | `users` (read) |
| 2. Adds a product with fits | `/admin/products/new` | `products`, `product_fits` |
| 3. Confirms it in the store | `/products` | reads |
| 4. Creates a bundle | `/admin/bundles` | `bundles`, `bundle_items` |
| 5. Views orders and changes status | `/admin/orders`, `/admin/orders/[id]` | `orders` |
| 6. Checks the dashboard | `/admin/dashboard` | reads `orders`, `order_items`, `products` |

## 6. Navigation

| Area | Items |
| --- | --- |
| Header (all users) | Logo, search box, active-vehicle chip with switcher, Bundles, cart with count, account menu |
| Account menu (user) | My Garage, Orders, Wishlist, Log out |
| Account menu (admin) | Same as user, plus Admin |
| Header (visitor) | Log in and Sign up instead of the account menu |
| Mobile | Hamburger drawer with the same items; search below the logo; cart and vehicle chip stay visible |
| Footer | About, contact placeholder, demo note |
| Admin | Left sidebar on desktop (Dashboard, Products, Vehicles, Bundles, Orders, Coupons), top tabs on mobile |

## 7. Edge cases

| Case | Behaviour |
| --- | --- |
| Visitor opens `/cart` | Redirect to `/login?next=/cart` (T-9) |
| Shopper opens `/admin` | 403 page (T-7) |
| Logged-in user opens `/login` | Redirect to `/` |
| Order id belongs to someone else, or does not exist | 404 page (T-8) |
| Product is hidden (`is_active = false`) | 404 on `/products/[id]`; still visible in the past orders that contain it |
| Session expired mid-action | Redirect to `/login?next=...`; cart is kept because it is stored in the database |
| Unknown route | 404 page with a link home |

## 8. Traceability

| PRD reference | Covered by |
| --- | --- |
| S-1 roles and private pages, T-7, T-8, T-9 | Sections 1, 3, 7 |
| FR-1 to FR-10 screens | Section 2 |
| O-1, O-2, O-5, O-7 screens | Section 2 |
| Shopper and admin journeys | Sections 4 and 5 |
| `TODO.md` sitemap, journeys and route access tasks | Sections 1 to 5 |
