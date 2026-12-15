# 03 Wireframes

Status: draft for review. Covers every screen in `docs/design/02-sitemap-and-access.md`, using the tokens and patterns in `01-brand-and-theme.md`.

Conventions
- Desktop frames are about 1024 px and up; mobile frames are 375 px.
- `[ Text ]` is a button, `[v]` a dropdown, `( )` a radio, `[x]` a checkbox, `[img]` an image, `*` a required field.
- `(ACCENT)` marks the single primary action on the view.
- Where mobile only differs by stacking, the note under the desktop frame says so instead of repeating it.

---

## 1. Header (all pages)

Desktop
```
+----------------------------------------------------------------------------+
| [gear] GearGarage   [ Search parts...              ]  Bundles  [Car Swift 2022 v]  Cart(2)  [User v] |
+----------------------------------------------------------------------------+
```
Logged out: `[User v]` becomes `Log in` and `Sign up`. No vehicle: the chip reads `[+ Add your vehicle]`.

Mobile
```
+--------------------------------------+
| [=]  GearGarage        [Car Swift v] [Cart 2] |
| [ Search parts...                  ] |
+--------------------------------------+
```
`[=]` opens a drawer: Bundles, My Garage, Orders, Wishlist, Admin (admin only), Log in or Log out.

Vehicle switcher menu (O-1)
```
+-----------------------------+
| Your garage                 |
| (o) Car   Maruti Swift 2022 |
| ( ) Bike  Bajaj Pulsar 2021 |
| ----------------------------|
| + Add a vehicle             |
| Manage garage               |
+-----------------------------+
```

---

## 2. Homepage `/`

Desktop
```
+----------------------------------------------------------------------------+
| HEADER                                                                     |
+----------------------------------------------------------------------------+
|  Parts that fit your ride.                                                 |
|  What do you ride?                                                         |
|  ( ) Car  ( ) Bike                                                         |
|  [Brand v] [Model v] [Year v]          [ Show parts that fit ] (ACCENT)    |
|  (When a vehicle is saved: "Showing parts for Maruti Swift 2022  Change")  |
+----------------------------------------------------------------------------+
|  Shop by category                                                          |
|  [Covers]  [Lights]  [Mats]  [Phone mounts]                                |
+----------------------------------------------------------------------------+
|  Bundles that save you more                                                |
|  [bundle card] [bundle card] [bundle card]                                 |
+----------------------------------------------------------------------------+
|  Fits your vehicle (only when a vehicle is saved)                          |
|  [product card] [product card] [product card] [product card]               |
+----------------------------------------------------------------------------+
| FOOTER                                                                     |
+----------------------------------------------------------------------------+
```
Mobile: hero dropdowns stack one per row, the button is full width, categories form a 2 by 2 grid, card rows become horizontal scroll.
Rules: Brand, Model and Year stay disabled until the previous one is chosen. Model and year options come from the `vehicles` table.

---

## 3. Catalogue `/products`

Desktop
```
+----------------------------------------------------------------------------+
| HEADER                                                                     |
+----------------------------------------------------------------------------+
| Products (24)                       Sort: [Newest v]                        |
| +----------------+  +-------------+ +-------------+ +-------------+        |
| | FILTERS        |  | [img]       | | [img]       | | [img]       |        |
| | Category       |  | Car cover   | | Floor mat   | | LED headlamp|        |
| |  ( ) All       |  | Covers      | | Mats        | | Lights      |        |
| |  ( ) Covers    |  | Rs 1,499    | | Rs 1,199    | | Rs 2,499    |        |
| |  ( ) Mats ...  |  | [Fits your  | |             | | Only 3 left |        |
| | Price          |  |  vehicle]   | |             | |             |        |
| |  Min [    ]    |  | [Add to cart]| |[Add to cart]| |[Add to cart]|        |
| |  Max [    ]    |  +-------------+ +-------------+ +-------------+        |
| | [x] Fits my    |  ...                                                    |
| |     vehicle    |  < 1 2 3 >                                              |
| | [Clear filters]|                                                         |
| +----------------+                                                         |
+----------------------------------------------------------------------------+
```
Mobile
```
+--------------------------------------+
| HEADER                               |
| Products (24)                        |
| [Filters (2)]            [Sort v]    |
| +----------+ +----------+            |
| | [img]    | | [img]    |            |
| | Name     | | Name     |            |
| | Rs 1,499 | | Rs 1,199 |            |
| | Fits tag | |          |            |
| | [Add]    | | [Add]    |            |
| +----------+ +----------+            |
| < 1 2 3 >                            |
+--------------------------------------+
```
`[Filters]` opens a bottom sheet with the same controls and an `[Apply]` button.

Product card (shared)
```
+---------------------+
| [img 4:3]           |
|  (Only 3 left)      |  <- top-left badge, only when stock is 5 or fewer
|  [v Fits your vehicle] <- only when it fits
| Name (2 lines max)  |
| Category            |
| Rs 1,499            |
| [ Add to cart ]     |  <- disabled and labelled "Out of stock" at zero
+---------------------+
```
States
- No vehicle saved: banner above the grid, "Add your vehicle to see parts that fit" with `[Add vehicle]`; the fit toggle is disabled with a tooltip.
- No results: icon, "No parts match these filters", `[Clear filters]`.
- Loading: 8 skeleton cards.
- All filters, sort and page are in the URL.

---

## 4. Product page `/products/[id]`

Desktop
```
+----------------------------------------------------------------------------+
| Home > Mats > All-weather floor mat                                        |
| +----------------------+  All-weather floor mat                            |
| | [ large image ]      |  Mats   ***** 4.5 (12 reviews)                    |
| |                      |  Rs 1,199                                         |
| | [thumb][thumb]       |  [v Fits your vehicle]   (or amber notice below)  |
| +----------------------+  In stock / Only 3 left / Out of stock            |
|                           Qty [- 1 +]   [ Add to cart ] (ACCENT)           |
|                           [ Add to wishlist ]  [ Notify me ] (out of stock)|
+----------------------------------------------------------------------------+
| Description                                                                |
| ...                                                                        |
+----------------------------------------------------------------------------+
| Compatible vehicles                                                        |
| Universal fit  |  or table: Type | Brand | Model | Year                    |
+----------------------------------------------------------------------------+
| Ask AI: will this fit?                                                     |
| [ Will this fit my 2022 Swift?                 ]  [ Check fit ]            |
| Answer: Yes. The fit list includes Maruti Swift 2022.                      |
+----------------------------------------------------------------------------+
| Customers say  (AI-generated from customer reviews)                        |
| "Buyers like the grip and the fit..."   [Fit: perfect] [Quality: solid]    |
+----------------------------------------------------------------------------+
| Reviews (12)                          [ Write a review ]                   |
| ***** Rohan - "Fits my Swift perfectly."                                   |
+----------------------------------------------------------------------------+
```
Does-not-fit notice (replaces the fit tag)
```
+----------------------------------------------------------+
| (!) This part does not fit your Maruti Swift 2022.       |
|     See compatible vehicles below.                       |
+----------------------------------------------------------+
```
Review form (dialog)
```
+-------------------------------+
| Write a review                |
| Rating *  [* * * * *]         |
| Review    [                 ] |
| [ Cancel ]  [ Submit ] (ACCENT)|
+-------------------------------+
```
Rules
- Mobile: image on top, details below, sticky bottom bar with price and `[Add to cart]`.
- Quantity is capped at stock. `[Add to cart]` is disabled at zero stock.
- AI box is pre-filled with the saved vehicle. On AI failure: "We could not check this right now. Please see the compatible vehicles list."
- "Customers say" appears at 3 or more reviews, with the label "AI-generated from customer reviews". Fewer than 3: "Be the first to review" or "Reviews appear here after three ratings".
- `[Write a review]` is shown to logged-in buyers only. Others see "Only customers who bought this can review it".
- Logged out and `[Add to cart]` clicked: redirect to `/login?next=/products/[id]`.

---

## 5. Bundles `/bundles`

```
+----------------------------------------------------------------------------+
| Bundles                                                                    |
| +--------------------------------------------+                             |
| | Starter pack for Swift      [Fits your vehicle]                           |
| | Cover + Mats + Mount                                                      |
| | [img][img][img]                                                           |
| | Rs 3,999   Rs 4,897 (struck)   You save Rs 898                            |
| | [ Add bundle to cart ]                                                    |
| +--------------------------------------------+                             |
+----------------------------------------------------------------------------+
```
The fit tag shows only if every item fits. Mobile: one card per row.

---

## 6. Cart `/cart`

Desktop
```
+----------------------------------------------------------------------------+
| Your cart (3 items)                                                        |
| +-----------------------------------------+ +----------------------------+ |
| | [img] Floor mat          Rs 1,199       | | Order summary              | |
| |       Qty [- 1 +]  Remove               | | Subtotal        Rs 3,897   | |
| |       (!) Does not fit your Swift       | | Installation    added later| |
| +-----------------------------------------+ | Total           Rs 3,897   | |
| | [img] Car cover          Rs 1,499       | | [ Proceed to checkout ]    | |
| |       Qty [- 2 +]  Remove               | | (ACCENT, blocked if empty) | |
| +-----------------------------------------+ +----------------------------+ |
+----------------------------------------------------------------------------+
```
Mobile: lines stack, summary becomes a sticky bottom bar with the total and `[Checkout]`.
States
- Empty: "Your cart is empty. Find parts for your Swift" with `[Browse parts]`.
- Qty at stock: the `+` button is disabled and "Only N available" appears.
- Fit warning: amber text with icon on each non-fitting line, plus a top banner if any line does not fit.
- Bundles: lines that came from a bundle are grouped under the bundle name with a `[ Remove bundle ]` action. The summary gets a "Bundle saving" row with a negative amount (for example -Rs 448). Removing the bundle removes its items.
- Installation is chosen at checkout (section 7), not in the cart; the cart summary says "Installation (optional) can be added at checkout".

---

## 7. Checkout `/checkout`

Desktop
```
+----------------------------------------------------------------------------+
| Checkout                                                                   |
| +-----------------------------------------+ +----------------------------+ |
| | 1. Delivery address                     | | Order summary              | |
| | Full name *      [                    ] | | Floor mat x1    Rs 1,199  | |
| | Phone *          [          ] (10 digits)| | Car cover x2    Rs 2,998  | |
| | Address *        [                    ] | | (!) 1 item may not fit     | |
| | [ Use my location ]                     | | Subtotal        Rs 4,197  | |
| | City *   [          ] Pincode * [      ]| | Installation    Rs 299    | |
| |                                         | | Coupon [      ][Apply]    | |
| | 2. Installation (optional)              | | Total           Rs 4,496  | |
| | [x] Professional installation Rs 299    | +----------------------------+ |
| |     Date [ dd/mm/yyyy ]  (past blocked) |                                |
| |                                         |                                |
| | 3. Payment (demo only)                  |                                |
| | (o) Card  ( ) UPI                       |                                |
| | Card no [            ] Expiry [  ] CVV [ ]                               |
| | [ Pay Rs 4,496 ] (ACCENT)               |                                |
| +-----------------------------------------+                                |
+----------------------------------------------------------------------------+
```
Mobile: summary collapses into an accordion above the form; `[Pay]` is full width.
States
- Location: allowed fills city and pincode; denied shows "Location permission denied. Please type your city and pincode." and the form stays editable.
- Field errors: inline under each field (phone must be 10 digits, pincode 6 digits).
- Processing: the button shows a spinner and "Processing payment" for about 2 seconds, then "Payment successful" and a redirect.
- Server failure on stock: red panel above the form, "Sorry, Floor mat has only 1 left. Nothing was charged," with `[Update cart]`.
- Empty cart: page blocks with "Your cart is empty" and `[Browse parts]`.
- Banner: "Demo payment. No real money is charged."
- Summary rows, in order: Subtotal, Bundle saving (if any), Coupon discount (if any), Installation (if chosen), Total.

---

## 8. Order confirmation `/checkout/success/[orderId]`

```
+----------------------------------------------------------------------------+
|  (check) Payment successful                                                |
|  Order #GG-1042 placed.                                                    |
|  Total Rs 4,496     Installation on 22 Dec                                 |
|  [ View order ]   [ Continue shopping ]                                    |
+----------------------------------------------------------------------------+
```

## 9. Order history `/orders` and order detail `/orders/[id]`

```
+----------------------------------------------------------------------------+
| Your orders                                                                |
| #GG-1042   14 Dec 2026   Rs 4,496   [Placed]     [ View ]                  |
| #GG-1038   02 Dec 2026   Rs 1,199   [Delivered]  [ View ]                  |
+----------------------------------------------------------------------------+
```
```
+----------------------------------------------------------------------------+
| Order #GG-1042                    [Placed] > Shipped > Delivered (stepper) |
| Items                                                                      |
|  Floor mat      x1   Rs 1,199                                              |
|  Car cover      x2   Rs 2,998                                              |
| Subtotal Rs 4,197 | Installation Rs 299 (22 Dec) | Discount Rs 0          |
| Total Rs 4,496                                                             |
| Delivery to: name, phone, address, city, pincode                           |
| Payment ref: DEMO-XXXX                                                     |
| [ Review a product ] per delivered item                                    |
+----------------------------------------------------------------------------+
```
Empty history: "No orders yet" with `[Browse parts]`. Not found or not yours: 404 page. Mobile: orders become cards; the stepper turns vertical.

---

## 10. My Garage `/garage`

```
+----------------------------------------------------------------------------+
| My Garage                                                                  |
| +--------------------------------------+ +--------------------------------+ |
| | [Car] Maruti Swift 2022  (ACTIVE)    | | Add a vehicle                  | |
| | [ Remove ]                           | | ( ) Car ( ) Bike               | |
| +--------------------------------------+ | [Brand v] [Model v] [Year v]   | |
| | [Bike] Bajaj Pulsar 2021             | | [ Save vehicle ] (ACCENT)      | |
| | [ Make active ]  [ Remove ]          | +--------------------------------+ |
| +--------------------------------------+                                   |
+----------------------------------------------------------------------------+
```
Empty: "Add your vehicle to see parts that fit". Mobile: add form moves below the list. Duplicate vehicle: "Already in your garage".

---

## 11. Login `/login` and Sign up `/signup`

```
+------------------------------+     +------------------------------+
| Log in                       |     | Create account               |
| Email *     [              ] |     | Name *      [              ]  |
| Password *  [              ] |     | Email *     [              ]  |
| [ Log in ] (ACCENT)          |     | Password *  [              ]  |
| New here? Sign up            |     | (min 6 characters)            |
+------------------------------+     | [ Sign up ] (ACCENT)          |
                                     | Have an account? Log in       |
                                     +------------------------------+
```
Errors: wrong login shows "Email or password is incorrect" (generic); duplicate email shows "An account with this email already exists" under the email field. Both screens are centred in a single card at every width.

---

## 12. Admin shell

Desktop
```
+----------------------------------------------------------------------------+
| GearGarage Admin                                       [Store] [User v]    |
+---------------+------------------------------------------------------------+
| Dashboard     |  (page content)                                            |
| Products      |                                                            |
| Vehicles      |                                                            |
| Bundles       |                                                            |
| Orders        |                                                            |
| Coupons       |                                                            |
+---------------+------------------------------------------------------------+
```
Mobile: sidebar becomes a horizontally scrolling tab bar.

### 12.1 Dashboard `/admin/dashboard` (O-5)
```
+----------------------------------------------------------------------------+
| [Revenue Rs 84,200] [Orders 36] [Products 32] [Low stock 4]                |
| Top 5 products                    | Low stock                              |
|  1 Floor mat           22 sold    |  Car cover   2 left   [ Edit ]         |
|  2 Phone mount         18 sold    |  LED lamp    1 left   [ Edit ]         |
+----------------------------------------------------------------------------+
```
### 12.2 Products list `/admin/products`
```
+----------------------------------------------------------------------------+
| Products   [ Search ]                                  [ + Add product ]   |
| Image | Name        | Category | Price   | Stock | Status | Actions         |
| [img] | Floor mat   | Mats     | 1,199   | 3 (!) | Active | Edit Hide Delete|
+----------------------------------------------------------------------------+
```
Delete on a product with orders hides it instead and says so. Mobile: table becomes cards.

### 12.3 Product form `/admin/products/new` and `/[id]`
```
+----------------------------------------------------------------------------+
| Add product                                                                |
| Name *         [                          ]                                |
| Category *     [v Covers]                                                  |
| Price (Rs) *   [      ]    Stock *  [     ]                                |
| Image URL *    [                          ]   [preview]                    |
| Description *  [                          ]  [ Generate with AI ] (O-6)    |
| [ ] Universal fit (fits every vehicle)                                     |
| Fits these vehicles (disabled when universal)                              |
|  Search [         ]                                                        |
|  [x] Car  Maruti Swift 2022     [ ] Car  Hyundai i20 2021     ...         |
| [ ] Active                                                                 |
| [ Cancel ]  [ Save product ] (ACCENT)                                      |
+----------------------------------------------------------------------------+
```
Server errors appear inline: "Price must be greater than 0", "Stock cannot be negative". AI failure: "Could not generate a description. Please write it manually."

### 12.4 Vehicles `/admin/vehicles`
```
+----------------------------------------------------------------------------+
| Add vehicle: ( ) Car ( ) Bike  Brand [      ] Model [      ] Year [    ] [Add] |
| Type | Brand  | Model | Year                                               |
+----------------------------------------------------------------------------+
```
### 12.5 Bundles `/admin/bundles`
```
+----------------------------------------------------------------------------+
| New bundle                                                                 |
| Name * [                    ]                                              |
| Items: [v Product] qty [1] [Add item]     Item total: Rs 4,897             |
|   Car cover x1   Rs 1,499  [Remove]                                        |
| Bundle price (Rs) * [ 3,999 ]   Saving: Rs 898 (must be lower than total)  |
| [ Save bundle ] (ACCENT)                                                   |
+----------------------------------------------------------------------------+
```
### 12.6 Orders `/admin/orders` and detail
```
+----------------------------------------------------------------------------+
| Orders   Status [v All]                                                    |
| #GG-1042 | Rohan | 14 Dec | Rs 4,496 | [Placed v] |  View                  |
+----------------------------------------------------------------------------+
```
Status change is a dropdown limited to Placed, Shipped, Delivered with a toast on save.
### 12.7 Coupons `/admin/coupons` (O-7)
Form: Code, percent or amount, minimum order, expiry date, one use per user. List below with active state.

---

## 13. Error, empty and loading states

```
404                                     403
+--------------------------------+      +--------------------------------+
| (!) Page not found             |      | (lock) You do not have access  |
| We could not find that page.   |      | to this page.                  |
| [ Back to home ]               |      | [ Back to home ]               |
+--------------------------------+      +--------------------------------+

Server error
+--------------------------------+
| Something went wrong           |
| Please try again.              |
| [ Try again ]  [ Home ]        |
+--------------------------------+
```
Toast examples: "Added to cart", "Vehicle saved", "Order status updated", "Could not save. Please try again."
Loading: skeletons for product grids, product page, tables and the order list; a button spinner for form submits.

## 14. AI shopping assistant (O-8, last priority)

```
                                  +------------------------------+
                                  | Gear assistant          [x]  |
                                  | You: rain protection for my  |
                                  |  Pulsar under Rs 2,000       |
                                  | Bot: Try these:              |
                                  |  [mini card] [mini card]     |
                                  | [ Ask about parts...  ] [>]  |
                                  +------------------------------+
                                                       [ chat bubble ]
```
A floating button at bottom right. Mobile: full-screen sheet. Answers list only real products from the database.

## 15. Traceability

| PRD reference | Frames |
| --- | --- |
| FR-2 | 1, 2, 10 |
| FR-3 to FR-6 | 3, 4 |
| FR-7 | 6 |
| FR-8, S-4, S-6 | 7, 8 |
| FR-9 | 9 |
| FR-10, S-5, O-5, O-6, O-7 | 12 |
| S-2, S-3 | 4 |
| S-5 | 5, 12.5 |
| O-1 to O-4 | 1, 2, 3, 6, 7 |
| O-8 | 14 |
| Usability states | 13 and the states notes under each frame |
