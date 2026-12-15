# 05 Server actions and fit logic

Status: draft for review. Covers PRD sections 5, 6, 8 and 9 and the Phase 0 task "list of server routes and actions" and "fit logic specification" in `TODO.md`. Builds on `02-sitemap-and-access.md` (who may call what) and `04-data-model.md` (tables).

## 1. Principles

1. The server decides. Prices, stock, fit, roles and ownership are always read from the database on the server; nothing the browser sends about them is trusted.
2. Pages read data on the server through shared functions in `lib/` (no HTTP hop). All changes go through route handlers under `app/api/`, so each action is a real URL that can be tested directly (T-7) and shown in the demo.
3. Every handler follows the same order: guard (login or role) -> validate input -> check ownership or eligibility -> database work -> respond. No step is skipped.
4. Only Prisma parameterised queries are used; no SQL built from strings.

## 2. Sessions and guards

| Item | Decision |
| --- | --- |
| Cookie | `gg_session`, httpOnly, `SameSite=Lax`, `Secure` in production, path `/`, 7-day expiry |
| Token | Signed JWT (HS256) using `SESSION_SECRET`, holding only the user id and an expiry. The role is not trusted from the token; guards read `users.role` from the database on each protected request, so a role change applies immediately |
| Password | bcrypt with cost 10; never returned or logged |
| Guards (in `lib/auth`) | `getSessionUser()` returns the user or null; `requireUser()` redirects pages to `/login?next=` and returns 401 for APIs; `requireAdmin()` additionally returns 403 (APIs) or the 403 page |
| `next` handling | Accepted only if it starts with `/` and not `//`; otherwise ignored |
| CSRF | `SameSite=Lax` plus a check that the `Origin` header matches the site on every non-GET request; JSON bodies only |
| Visitor vehicle | Cookie `gg_vehicle` (vehicle id only, not signed, treated as untrusted and validated against `vehicles`); merged into `user_vehicles` on signup or login |
| Rate limits | Simple per-IP limits on login, signup, AI and geocode routes. Note: in-memory counters reset on serverless cold starts, so this is a basic brake, not a guarantee |

## 3. Response and error format

Success: `200` or `201` with JSON data. Errors always use:

```json
{ "error": { "code": "VALIDATION", "message": "Phone must be 10 digits", "fields": { "phone": "Phone must be 10 digits" } } }
```

| Status | Code | Used for |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | Malformed JSON, wrong origin |
| 401 | `UNAUTHENTICATED` | Not logged in |
| 403 | `FORBIDDEN` | Logged in but not an admin |
| 404 | `NOT_FOUND` | Missing record, or a record owned by another user |
| 409 | `CONFLICT` | Duplicate email, duplicate review, insufficient stock at checkout |
| 422 | `VALIDATION` | Field rules failed (with `fields`) |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `SERVER_ERROR` | Unexpected; generic message, details only in server logs |

Validation uses Zod schemas kept in `lib/validation`, shared by the forms (for early feedback) and the handlers (the real check).

## 4. Route catalogue

Access: **P** public, **U** user (login), **A** admin. "Owner" means the query includes the logged-in user's id.

### Auth and garage

| Method and path | Access | Input | Tables read / written | Notes |
| --- | --- | --- | --- | --- |
| POST `/api/auth/signup` | P | name, email, password | W `users`; merges `gg_vehicle` into `user_vehicles` | Role forced to `user`; duplicate email -> 409 (T-10) |
| POST `/api/auth/login` | P | email, password | R `users` | Generic error "Email or password is incorrect" |
| POST `/api/auth/logout` | U | none | none | Clears cookie |
| GET `/api/auth/me` | P | none | R `users`, `user_vehicles` | Returns user and active vehicle or null |
| GET `/api/vehicles` | P | `type`, `brand`, `model` (each optional) | R `vehicles` | Returns the next dropdown level (brands, then models, then years with vehicle ids) |
| GET `/api/garage` | U | none | R `user_vehicles`, `vehicles` | Owner |
| POST `/api/garage` | U | vehicleId | W `user_vehicles` | First vehicle becomes active; duplicate -> 409 |
| PATCH `/api/garage/[vehicleId]` | U | `isActive: true` | W `user_vehicles` | Transaction: deactivate others, activate this one |
| DELETE `/api/garage/[vehicleId]` | U | none | W `user_vehicles` | If the active one is removed, the most recently added other (by `user_vehicles.created_at`) becomes active |
| POST `/api/vehicle-choice` | P | vehicleId | none (sets `gg_vehicle` cookie) | For visitors on the homepage |

### Catalogue

| Method and path | Access | Input | Tables | Notes |
| --- | --- | --- | --- | --- |
| GET `/api/products` | P | `q`, `category`, `min`, `max`, `fit`, `sort`, `page` | R `products`, `product_fits` | Same filters as the page URL; only `is_active` products; page size 12 |
| GET `/api/products/[id]` | P | none | R `products`, `product_fits`, `vehicles`, `reviews`, `review_summaries` | Hidden product -> 404 |
| GET `/api/bundles` | P | none | R `bundles`, `bundle_items`, `products`, `product_fits` | Includes saving and bundle fit flag |

### Cart and checkout

| Method and path | Access | Input | Tables | Notes |
| --- | --- | --- | --- | --- |
| GET `/api/cart` | U | none | R `cart_items`, `products`, `cart_bundles` | Owner; includes fit flags and live subtotal |
| POST `/api/cart` | U | productId, quantity (default 1) | W `cart_items` | Upsert: raises quantity; capped at stock; inactive or zero-stock product -> 409 |
| PATCH `/api/cart/[productId]` | U | quantity | W `cart_items` | 1 to stock; below 1 is rejected (use DELETE) (T-6) |
| DELETE `/api/cart/[productId]` | U | none | W `cart_items` | |
| POST `/api/cart/bundles` | U | bundleId | W `cart_bundles`, `cart_items` | Adds the bundle's items; each capped at stock |
| DELETE `/api/cart/bundles/[bundleId]` | U | none | W `cart_bundles`, `cart_items` | Removes the bundle's quantities from the cart |
| POST `/api/coupons/validate` | U | code | R `coupons`, `orders` | Returns the discount preview or the reason it fails |
| POST `/api/checkout` | U | address, installation, payment method, optional coupon | W `orders`, `order_items`, `products`, `cart_items`, `cart_bundles` | Single transaction, see section 6 |

### Orders and reviews

| Method and path | Access | Input | Tables | Notes |
| --- | --- | --- | --- | --- |
| GET `/api/orders` | U | none | R `orders` | Always `where user_id = me` |
| GET `/api/orders/[id]` | U | none | R `orders`, `order_items`, `products` | `where id and user_id = me`; else 404 (T-8) |
| POST `/api/products/[id]/reviews` | U | rating, text | R `order_items`, `orders`; W `reviews`, `review_summaries` | Buyer only (T-12), once per product, see section 8 |

### AI and location

| Method and path | Access | Input | Tables | Notes |
| --- | --- | --- | --- | --- |
| POST `/api/ai/fit-check` | P, rate limited | productId, question, optional vehicleId | R `products`, `product_fits`, `vehicles` | See section 7 |
| POST `/api/ai/chat` | P, rate limited | message | R `products`, `product_fits` | O-8; answers only with real product rows |
| GET `/api/geocode` | U | lat, lon | none | Server proxy to OpenStreetMap Nominatim; see section 9 |

### Wishlist and Notify me (O-7)

| Method and path | Access | Tables |
| --- | --- | --- |
| POST and DELETE `/api/wishlist/[productId]` | U | W `wishlist_items` |
| POST `/api/notify/[productId]` | U (only when stock is 0) | W `notify_requests` |

### Admin (all return 401 logged out, 403 for a shopper)

| Method and path | Input | Tables | Notes |
| --- | --- | --- | --- |
| GET `/api/admin/products` | search, page | R `products` | Includes hidden products and low-stock marker |
| POST `/api/admin/products` | product fields, `isUniversal`, `vehicleIds[]` | W `products`, `product_fits` | Price > 0, stock >= 0 (T-11); transaction |
| PATCH `/api/admin/products/[id]` | same, partial | W `products`, `product_fits` | Replaces the fit rows in a transaction |
| DELETE `/api/admin/products/[id]` | none | W `products` | Hides (`is_active = false`) if the product has orders; hard-deletes only if never ordered |
| POST `/api/admin/vehicles` | type, brand, model, year | W `vehicles` | Duplicate -> 409 |
| POST, PATCH, DELETE `/api/admin/bundles` | name, items, bundlePrice | W `bundles`, `bundle_items` | Bundle price must be lower than the item total |
| GET `/api/admin/orders`, GET `/api/admin/orders/[id]` | status filter | R `orders`, `order_items` | All users' orders |
| PATCH `/api/admin/orders/[id]/status` | status | W `orders` | Allowed values placed, shipped, delivered; forward moves only |
| GET `/api/admin/dashboard` | none | R `orders`, `order_items`, `products` | O-5 |
| POST, PATCH `/api/admin/coupons` | code, discount, minOrder, expiry | W `coupons` | O-7 |
| POST `/api/admin/ai/describe` | name, category | none | O-6; AI draft returned, not saved |

## 5. Validation rules

| Field | Rule |
| --- | --- |
| Name | 2 to 80 characters, trimmed |
| Email | Valid format, lower-cased, unique |
| Password | At least 6 characters, at most 72 (bcrypt limit) |
| Phone | Exactly 10 digits |
| Pincode | Exactly 6 digits |
| Address, city | 3 to 200 and 2 to 60 characters |
| Price | Integer rupees, greater than 0 |
| Stock | Integer, 0 or more |
| Quantity | Integer, 1 or more, not above current stock |
| Rating | Integer 1 to 5 |
| Review text | 5 to 1,000 characters |
| Image URL | `https` URL, or a path that starts with `/products/` for images stored in the repository |
| Install date | Today or later, at most 90 days ahead; checked on the server |
| Question for AI | 3 to 300 characters |

## 6. Checkout transaction (FR-8, S-4, S-5, T-3, T-5, T-6)

Input from the browser is only: address fields, whether installation is wanted and its date, payment method, optional coupon code. No prices, totals or item lists are accepted.

Steps, all inside one database transaction:

1. Guard `requireUser`; validate address, install date and payment method (422 with field errors).
2. Read the user's `cart_items` joined to current `products`. If empty -> 409 "Your cart is empty" (T-5).
3. For each line: product must be active and `stock >= quantity`. Collect every failure; if any, abort and return 409 listing each item and its available stock (nothing saved).
4. Compute `subtotal` from current database prices.
5. Bundle saving: for each `cart_bundles` row, if the cart still contains at least the bundle's item quantities, saving = (sum of item prices x quantity) - `bundle_price`, times the bundle quantity; otherwise ignore that row.
6. Coupon (O-7), if given: exists, not expired, `subtotal >= min_order`, and (if one use per user) the user has no earlier order with this coupon. Percent or fixed amount, never above the subtotal.
7. `installation_fee` = Rs 299 once per order when installation is selected, else 0. Total = subtotal - bundle saving - coupon + installation fee. `orders.discount` = bundle saving + coupon.
8. Create `orders` (status `placed`, `payment_ref` = `DEMO-` + random) and `order_items` with `price_at_purchase`.
9. Reduce stock per line with a guarded update (`stock = stock - qty where id = ? and stock >= qty`); if no row is updated, roll back and report that item (protects against two buyers at once).
10. Delete the user's `cart_items` and `cart_bundles`.
11. Commit; respond with the order id. Any thrown error rolls everything back, so stock and cart stay unchanged.

Fake payment: card and UPI details are validated in the browser only and are never sent to the server or stored. The server records only the method and a generated `payment_ref`. The "processing" delay is client-side.

Display order number: `GG-` + (1000 + `orders.id`).

## 7. Fit logic (FR-5, S-2, S-5, O-3)

### Definition

A product fits a vehicle when:
`product.is_universal = true` OR a row exists in `product_fits` with that product and that vehicle.

Fit is per exact vehicle row (type, brand, model, year). The admin form helps by offering "select all years of this model" to avoid ticking each row.

The "active vehicle" is, in order: the user's `user_vehicles` row with `is_active = true`; for a visitor, the validated `gg_vehicle` cookie; otherwise none.

### Outcomes

| State | Meaning | UI |
| --- | --- | --- |
| `fits` | Rule above is true | "Fits your vehicle" tag |
| `no-fit` | A vehicle exists and the rule is false | No tag; product page shows "does not fit"; cart and checkout show a warning |
| `unknown` | No active vehicle | No tag and no warning; prompt "Add your vehicle to see parts that fit" |

### Functions (in `lib/fit.ts`)

| Function | Purpose |
| --- | --- |
| `getFitSet(vehicleId, productIds)` | One query: product ids among the list that are universal or linked to the vehicle. Used by the catalogue, cart and bundles, so there is no query per card |
| `fitState(product, fitSet, vehicleId)` | Returns `fits`, `no-fit` or `unknown` |
| `fitsOnlyWhere(vehicleId)` | Prisma `where` clause used by the "Fits my vehicle only" filter: `{ OR: [{ isUniversal: true }, { fits: { some: { vehicleId } } }] }`, combined with the other filters by AND |
| `bundleFitState(bundle, vehicleId)` | `fits` only if every item in the bundle fits; `no-fit` if any does not; `unknown` with no vehicle |

The same functions are used by pages, API routes and the AI fit checker, so the tag and the AI answer cannot disagree.

### Rules

- "Fits my vehicle only" with no vehicle saved is ignored and the page shows the add-vehicle prompt.
- Multi-vehicle garage: only the active vehicle drives tags and filters (O-1). Switching the active vehicle changes them on the next request.
- A bundle's tag never uses the bundle price or stock, only item fit.

## 8. Reviews and AI summary (S-3, T-12)

Eligibility: the user has an `order_items` row for the product through one of their own orders (any status). They may post one review per product (unique key; second attempt -> 409).

Flow in `POST /api/products/[id]/reviews`:
1. Guard, validate rating and text, check eligibility (else 403 "Only customers who bought this can review it").
2. Insert the review and commit it first, so a failing AI call never loses the review.
3. Count the product's reviews. If the count is 3 or more, call the AI to produce `summary` (2 to 3 sentences) and 3 to 4 `tags`; upsert `review_summaries` with `review_count_at_generation`.
4. If the AI call fails, keep the older summary (or none) and still return success. The next review tries again.

The summary is regenerated only when a review is added, never on page view. The page shows the average rating and count from `reviews`, and the summary labelled "AI-generated from customer reviews".

## 9. AI contracts (S-2, S-3, O-6, O-8)

All AI calls run in server code in `lib/ai`, which hides the provider behind one function. The key is read only from `AI_API_KEY`. An optional `AI_PROVIDER` variable (`claude` or `gemini`, default `claude`) lets either key be used; it is a small addition to the PRD's three variables.

### Fit checker

- Input to the model: product name, `is_universal`, the list of fitting vehicles (as text lines), and the shopper's question. Instruction: answer using only this list; if the vehicle is not in the list and the product is not universal, the answer is No.
- Required output: JSON `{ "answer": "yes" | "no", "reason": "one sentence" }`. The server parses and validates it; anything else counts as a failure.
- Consistency check: when the request includes a `vehicleId` (pre-filled from the saved vehicle), the server computes the truth with `fitState`. If the AI disagrees, the server's answer wins and the reason is built from a template ("Yes. Maruti Swift 2022 is on the fit list."). This keeps the tag and the answer identical.
- Failure (timeout, bad output, missing key): return a friendly message and no answer: "We could not check this right now. Please see the compatible vehicles list." The page still works (T-13).

### Review summary

- Input: up to the 30 most recent reviews (rating and text). Instruction: summarise only what reviewers said; no new claims.
- Output JSON: `{ "summary": "...", "tags": ["Fit: perfect", "..."] }`; validated for length (summary under 400 characters, 3 to 4 tags under 30 characters each).

### Description writer (O-6) and assistant (O-8)

- Description: input name and category; output a draft of 2 to 3 sentences; shown in the form for the admin to edit; never saved automatically.
- Assistant: the server first selects candidate products from the database using the user's active vehicle and the query terms and price limit, then passes only those rows to the model, which must reply using only them. Product names and ids in the reply are checked against the candidate list before display.

### Safety for all AI routes

- User text is passed as data, never as instructions; the system prompt states this.
- Rate limited; output length capped; timeouts of about 10 seconds.
- Prompts and responses are not logged with personal data.

## 10. Location (S-6, T-14)

1. The browser asks for permission with the Geolocation API. If denied or unavailable, show "Location permission denied. Please type your city and pincode." and leave the form editable (T-14).
2. If allowed, the browser calls `GET /api/geocode?lat=..&lon=..`.
3. The server validates the numbers, calls OpenStreetMap Nominatim reverse geocoding with a generic `User-Agent` of `GearGarage/1.0`, respects its usage policy (at most one request per second, no bulk use), and returns only `city` and `pincode`.
4. The form fills those two fields; the shopper can still edit them. Any failure leaves the form as it was and shows a short message. The coordinates are not stored.

## 11. Admin order status

Allowed transitions: `placed -> shipped -> delivered`. Moving backwards or skipping is rejected with 422 so demo data stays consistent. The shopper sees the new status on `/orders/[id]`.

## 12. Concurrency and failure notes

| Case | Handling |
| --- | --- |
| Two buyers, one item left | Guarded stock update inside the transaction; the second buyer gets a 409 naming the item |
| Admin hides a product that is in a cart | Cart shows it as unavailable and checkout blocks it with the item named |
| Price changes between cart and pay | Checkout uses the current database price; the confirmation shows the price paid |
| Double click on Pay | The button disables on submit; the server also rejects a second checkout because the cart is already empty |
| Session expires during checkout | 401, redirect to login, cart is kept in the database |

## 13. Traceability

| PRD reference | Section |
| --- | --- |
| FR-1 | 2, 4 |
| FR-2 | 4 (garage routes), 7 |
| FR-3, FR-4 | 4 (catalogue), 7 |
| FR-5 | 7 |
| FR-7 | 4 (cart) |
| FR-8, S-4, T-3, T-5, T-6 | 6, 12 |
| FR-9, S-1, T-8 | 4 (orders), 2 |
| FR-10, T-11 | 4 (admin), 5, 11 |
| S-2, T-13 | 9 |
| S-3, T-12 | 8, 9 |
| S-5 | 4, 6, 7 |
| S-6, T-14 | 10 |
| O-3, O-5, O-6, O-7, O-8 | 4, 6, 7, 9 |
| Security section 9 | 1, 2, 3, 9 |

## 14. Differences from the PRD (flagged for approval)

| Change | Reason |
| --- | --- |
| Optional `AI_PROVIDER` environment variable | Lets either a Claude or a Gemini key be used, as the PRD allows |
| Server proxy for Nominatim | Lets the server set a proper `User-Agent` and keeps the geocoding behind validation |
| Server overrides the AI answer when it contradicts the fit rule | Guarantees the tag and the AI answer never disagree in the demo |
| Reviews open to any buyer of the product, in any order status | Simplest reading of "buyers"; alternative is delivered orders only |
| Installation fee charged once per order | The PRD says "Rs 299 plus date" for the order, not per item |
| Forward-only order status | Keeps the demo data consistent |
