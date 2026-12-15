# 06 Assets and seed plan

Status: draft for review. Covers PRD sections 5 (FR-3), 7 and 10 and the Phase 0 task "source for product images and the vehicle list" in `TODO.md`. This file defines what the seed script (`prisma/seed.ts`, built in Phase 2) creates and where the product images come from.

Note: the data is demo data. Product names are generic (no brand names or trademarks) and the fit lists are illustrative, not real compatibility data.

## 1. Targets

| Target (PRD) | This plan |
| --- | --- |
| 10+ vehicle models | 13 models, 14 vehicle rows (7 cars, 6 bikes) |
| 30+ products across covers, lights, mats, phone mounts | 33 products (8 covers, 8 lights, 9 mats, 8 phone mounts) |
| Demo shopper and demo admin | Rohan (shopper) and Meera (admin), plus 3 extra buyers |
| A few sample reviews | 12 reviews on 4 products |
| Re-runnable reset | One command rebuilds all demo data |

## 2. Vehicles (14 rows)

Codes are used only in this document to keep the fit column short.

| Code | Type | Brand | Model | Year |
| --- | --- | --- | --- | --- |
| V1 | car | Maruti Suzuki | Swift | 2022 |
| V2 | car | Maruti Suzuki | Swift | 2019 |
| V3 | car | Hyundai | i20 | 2021 |
| V4 | car | Tata | Nexon | 2022 |
| V5 | car | Honda | City | 2021 |
| V6 | car | Mahindra | Thar | 2022 |
| V7 | car | Toyota | Innova Crysta | 2020 |
| V8 | car | Maruti Suzuki | Baleno | 2022 |
| B1 | bike | Bajaj | Pulsar 150 | 2021 |
| B2 | bike | Honda | Activa 6G | 2022 |
| B3 | bike | Royal Enfield | Classic 350 | 2022 |
| B4 | bike | TVS | Apache RTR 160 | 2021 |
| B5 | bike | Hero | Splendor Plus | 2022 |
| B6 | bike | Yamaha | FZ-S | 2021 |

(8 car rows and 6 bike rows: Swift appears twice with different years, so there are 7 car models and 6 bike models.)

## 3. Products (33)

"All cars" means V1 to V8; "all bikes" means B1 to B6. "Universal" sets `is_universal = true` and has no `product_fits` rows. Stock values include deliberate low and zero cases for O-4.

### Covers

| ID | Name | Price (Rs) | Stock | Fits |
| --- | --- | --- | --- | --- |
| P01 | Swift Body Cover | 1,499 | 25 | V1, V2 |
| P02 | Hatchback Body Cover | 1,299 | 40 | V1, V2, V3, V8 |
| P03 | SUV Body Cover | 1,899 | 18 | V4, V6, V7 |
| P04 | Sedan Body Cover | 1,599 | 15 | V5 |
| P05 | Sport Bike Body Cover | 599 | 3 (low) | B1, B4, B6 |
| P06 | Scooter Body Cover (Activa) | 449 | 30 | B2 only |
| P07 | Cruiser Bike Cover (Classic 350) | 749 | 12 | B3 |
| P08 | Commuter Bike Cover | 549 | 35 | B1, B5, B6 |

### Lights

| ID | Name | Price (Rs) | Stock | Fits |
| --- | --- | --- | --- | --- |
| P09 | LED Headlight Bulb (H4) for Bikes | 899 | 22 | B1, B3, B4, B5, B6 |
| P10 | LED Headlight Kit for Cars | 2,499 | 14 | V1, V2, V3, V8 |
| P11 | Fog Lamp Set (Swift) | 1,699 | 2 (low) | V1, V2 |
| P12 | Fog Lamp Set (Nexon) | 1,899 | 10 | V4 |
| P13 | LED Ambient Interior Strip Kit | 799 | 50 | Universal |
| P14 | Flexible LED DRL Strip | 649 | 28 | Universal |
| P15 | Bike Auxiliary Fog Light Pair | 1,499 | 16 | B1, B3, B4, B6 |
| P16 | LED Tail Light Bulb Set (Activa) | 349 | 0 (out of stock) | B2 |

### Mats

| ID | Name | Price (Rs) | Stock | Fits |
| --- | --- | --- | --- | --- |
| P17 | All-Weather Floor Mats (Swift 2022) | 1,199 | 20 | V1 |
| P18 | All-Weather Floor Mats (Swift 2019) | 1,099 | 15 | V2 |
| P19 | Floor Mats (i20) | 1,249 | 12 | V3 |
| P20 | Floor Mats (Nexon) | 1,399 | 14 | V4 |
| P21 | Floor Mats (City) | 1,349 | 10 | V5 |
| P22 | Floor Mats (Thar) | 1,599 | 8 | V6 |
| P23 | 7-Seater Floor Mats (Innova Crysta) | 2,199 | 6 | V7 |
| P24 | Anti-Slip Dashboard Mat | 299 | 60 | Universal |
| P33 | Scooter Foot Mat (Activa) | 599 | 22 | B2 |

### Phone mounts

| ID | Name | Price (Rs) | Stock | Fits |
| --- | --- | --- | --- | --- |
| P25 | Magnetic Phone Mount (adhesive plate) | 499 | 45 | Universal |
| P26 | Universal Phone Gripper | 399 | 55 | Universal |
| P27 | Air-Vent Phone Mount for Cars | 749 | 30 | All cars |
| P28 | Handlebar Phone Mount for Bikes | 449 | 40 | All bikes |
| P29 | Waterproof Bike Mount with USB Charger | 1,299 | 18 | B1, B3, B4, B6 |
| P30 | Scooter Phone Holder (Activa) | 379 | 20 | B2 |
| P31 | Wireless Charging Car Mount | 1,799 | 4 (low) | V1, V2, V3, V4, V5, V8 |
| P32 | Mirror-Mount Phone Holder | 399 | 25 | B2, B5, B6 |

Product descriptions are 2 to 3 plain sentences each, written in the seed file. Names are unique.

### Why these rows (demo coverage)

| Check | Provided by |
| --- | --- |
| T-1: save a Swift 2022, filter to fitting parts | Many rows fit V1 (P01, P02, P10, P11, P17, P27, P31 and the universal items) |
| T-2: a part that does not fit shows no tag | P06 Scooter Body Cover fits the Activa only |
| Mats + under Rs 1,500 + fits my vehicle (FR-4) | For V1: P17 (1,199) and P24 (299, universal) match; P23 and P22 are filtered out |
| Low stock and out of stock (O-4) | P05, P11, P31 low; P16 at zero |
| Multi-vehicle garage (O-1) | Rohan owns V1 and B1; B1 has its own matching products |
| Cart fit warning (O-3) | Adding P06 while V1 is active triggers the warning |
| T-4: admin adds a product with fits | Admin adds a new product during the demo; the seed leaves room to add one |

## 4. Bundles (3)

| Bundle | Items | Item total (Rs) | Bundle price (Rs) | Saving (Rs) | Fits |
| --- | --- | --- | --- | --- | --- |
| Swift Starter Pack | P01, P17, P27 | 3,447 | 2,999 | 448 | V1 (every item fits V1) |
| Pulsar Ride Pack | P05, P28, P15 | 2,547 | 2,199 | 348 | B1 |
| Universal Cabin Pack | P13, P25, P24 | 1,597 | 1,299 | 298 | All vehicles |

## 5. Users, orders and reviews

Passwords for demo logins are defined in the seed script and copied to the README (they are not stored in this document). They are hashed with bcrypt in the database.

| User | Role | Email | Garage |
| --- | --- | --- | --- |
| Rohan | user | `rohan@example.com` | V1 (active), B1 |
| Meera | admin | `meera.admin@example.com` | none |
| Anita | user | `anita@example.com` | V3 |
| Vikram | user | `vikram@example.com` | B1 |
| Sneha | user | `sneha@example.com` | V1 |
| Karan | user | `karan@example.com` | none |
| Divya | user | `divya@example.com` | none |

Because the live site is public, the demo admin login is for demonstration only; rotate or remove it after the demo.

Karan and Divya are extra buyers added in step 2.1 so every review has a matching order (see the two extra orders below).

### Orders (9)

Past orders so history, statuses and reviews work from the first load. Each has realistic address data (fictional), `price_at_purchase` equal to the seed price, and `payment_ref` of the form `DEMO-xxxx`.

| Buyer | Items | Status | Purpose |
| --- | --- | --- | --- |
| Anita | P17, P01 | Delivered | Review eligibility |
| Vikram | P17, P28 | Delivered | Review eligibility |
| Sneha | P17, P01, P28 | Delivered | Review eligibility |
| Rohan | P28 | Delivered | Rohan can write the third review live on P28 (S-3 demo) |
| Rohan | P17 | Shipped | Shows status in history |
| Anita | P09 | Placed | Admin can move it forward live |
| Vikram | P05 plus installation (Rs 299, a future date) | Placed | Shows installation line (S-4) |
| Karan | P17, P01, P09 | Delivered | Third P01 review, fourth P17 review, first extra P09 review |
| Divya | P17, P09 | Delivered | Fifth P17 review, second P09 review |

### Reviews (12)

| Product | Reviews | Notes |
| --- | --- | --- |
| P17 Swift 2022 mats | 5 (mixed 4 and 5 stars, one 3) | Above the threshold, so a cached AI summary row is seeded |
| P01 Swift Body Cover | 3 | Exactly at the threshold; cached summary seeded |
| P28 Handlebar Mount | 2 | Below the threshold; Rohan's live third review creates the summary (S-3 demo) |
| P09 LED Bulb (bikes) | 2 | No summary |

Seeded summaries are written by hand in the seed file and marked as normal `review_summaries` rows, so the demo works even if the AI key fails. Reviewers must have a matching delivered order so the seed data obeys the buyer-only rule. P17 reviews come from Anita, Vikram, Sneha, Karan and Divya.

## 6. Coupons (O-7)

| Code | Rule | Purpose |
| --- | --- | --- |
| `WELCOME10` | 10 percent off, minimum order Rs 999, expires one year after seeding, one use per user | Valid coupon |
| `GEAR200` | Rs 200 off, minimum order Rs 1,500, expires one year after seeding | Minimum-order test |
| `EXPIRED50` | 50 percent off, expired | Expiry test |

## 7. Product images

Requirements (PRD): real images for all 30+ products, none broken, stored as URLs in the database, alt text on all.

| Decision | Detail |
| --- | --- |
| Source | Royalty-free photos (Unsplash, Pexels, or Wikimedia Commons with a permissive licence), chosen by hand per product type |
| Result (step 2.1) | Commons had no usable free photos of car covers, car headlights, phone mounts or dashboard mats, so 15 products have real photos and 18 have generated placeholders (see `docs/image-credits.md`) |
| Storage | Downloaded into the repository under `public/products/` and referenced as `/products/p01-swift-body-cover.jpg`. This removes the risk of hotlinked images disappearing or blocking the live site |
| Fallback | If no suitable photo is found for a product, use a generated branded placeholder (SVG with the category icon on the dark surface colour). A broken image is never allowed |
| Format and size | 4:3 JPEG or WebP, 800 x 600, under 150 KB, served through `next/image` |
| File naming | `pNN-short-name.jpg`, matching the product id used in this document |
| Sharing | Similar products may share one photo (for example the three SUV and hatchback covers), but each product must have its own file name so photos can be swapped later |
| Alt text | Built as `{product name} ({category})`; never empty |
| Credits | A table of file, source URL, author and licence kept in `docs/image-credits.md` (created when the images are collected) |
| Check | A script in the seed step opens every `image_url` (file exists for `/products/...`, or the URL answers 200 for `https`) and fails the seed if any is missing; a manual browser pass covers all 33 before release (risk row in PRD section 13) |

Because stock photos rarely show a specific car, the images are generic by category. The product name and fit list carry the vehicle information.

## 8. Seed script behaviour

| Item | Decision |
| --- | --- |
| Command | `npm run seed` (wired to `prisma db seed`) |
| Reset | Inside one transaction, deletes demo rows in foreign-key order and re-inserts everything with fixed ids, so it can be re-run any number of times and always ends in the same state |
| Safety | Refuses to run when `NODE_ENV=production` unless the flag `--reset` is passed, because it wipes data |
| Order of creation | vehicles, users, user_vehicles, products, product_fits, bundles, bundle_items, coupons, orders, order_items, reviews, review_summaries |
| Idempotent counters | After inserting fixed ids, the id sequences are reset so new rows continue from the next number |
| Secrets | Passwords hashed at seed time; no keys are read or printed |

### Seed self-checks (fail the run if any is false)

1. At least 10 vehicle models and 30 products exist.
2. Every non-universal product has at least one `product_fits` row; universal products have none.
3. Every vehicle has at least one product that fits it besides the universal ones.
4. At least one product has stock 0 and at least three have stock 5 or less.
5. P06 fits only B2.
6. Every bundle's item total is greater than its bundle price.
7. Every review author has an order containing that product.
8. Every `image_url` resolves.

## 9. Admin helpers that this data needs

When adding fits, the admin product form (wireframe 12.3) offers shortcuts so ticking 14 boxes is not needed: "all years of this model", "all models of this brand", "all cars", "all bikes". These only fill the multi-select; the saved result is still plain `product_fits` rows.

## 10. Traceability

| PRD reference | Section |
| --- | --- |
| FR-3 seed requirements (30+ products, 10+ models) | 1, 2, 3 |
| Section 7 seed script rules | 5, 8 |
| FR-5, T-1, T-2 | 3 (coverage table) |
| S-3, T-12 | 5 |
| S-5 | 4 |
| O-4, O-7 | 3, 6 |
| Section 10 images, alt text | 7 |
| Section 13 risk: broken images | 7, 8 |

## 11. Differences from the PRD (flagged for approval)

| Change | Reason |
| --- | --- |
| Images stored in `public/products/` and referenced by path | Avoids broken hotlinks; still a URL in `image_url`. Alternative: external `https` URLs only |
| Three extra demo buyers besides the shopper and admin | Needed so reviews respect the buyer-only rule |
| Demo coupons and 7 sample orders | Makes history, statuses and the coupon rules demonstrable from the first load |
| Seed refuses to run in production without `--reset` | Prevents accidental data loss on the live database |
