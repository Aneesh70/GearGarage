# 07 Design review

Status: draft for review. This is task 7 of Phase 0: a review of `01` to `06` against the PRD, accessibility and responsiveness. Small clear-cut problems were fixed during the review; the rest are listed with an action.

## 1. Method

1. Checked that every PRD requirement ID (FR-1 to FR-10, S-1 to S-6, O-1 to O-8, T-1 to T-14) appears in at least one design file (search of `docs/design/`).
2. Calculated WCAG contrast ratios for every colour pair in the theme (script run on the hex values in `01-brand-and-theme.md`).
3. Walked each wireframe at 375 px and desktop for layout, tap targets, and states.
4. Cross-read the six files for contradictions (routes, tables, rules, numbers).

Result: all 38 requirement IDs are covered. 17 findings: 5 fixed in this review, 7 carried into the build with a named place to handle them, 5 need a decision or confirmation (F-12 to F-16; the 11 decisions are in section 7).

## 2. PRD coverage

| PRD item | Designed in |
| --- | --- |
| FR-1 Accounts and roles | 02 (access), 03 (login, signup), 05 (sessions, auth routes) |
| FR-2 Vehicle profile | 03 (header, home, garage), 04 (`user_vehicles`), 05 (garage routes) |
| FR-3 Catalogue and seed data | 03 (catalogue), 04, 06 (33 products, 14 vehicle rows) |
| FR-4 Search, filter, sort | 02 (URL filters), 03 (catalogue), 05 (`GET /api/products`) |
| FR-5 Fit logic and tag | 01 (tag pattern), 03, 05 section 7 |
| FR-6 Product page | 03 section 4 (image, price, stock, vehicles list, quantity), 01 (stock labels) |
| FR-7 Cart | 03 section 6, 05 (cart routes), 04 (`cart_items`, `cart_bundles`) |
| FR-8 Checkout | 03 section 7, 05 section 6 (transaction), 04 |
| FR-9 Order history | 02, 03 section 9, 05 (`where user_id = me`) |
| FR-10 Admin panel | 02, 03 section 12, 05 (admin routes), 06 section 9 (fit helpers) |
| S-1 Roles and private pages | 02 sections 1, 3, 7; 05 section 2 |
| S-2 AI fit checker | 03 section 4, 05 section 9 |
| S-3 Reviews and summary | 03 section 4, 05 section 8, 06 section 5 |
| S-4 Installation | 03 section 7, 05 section 6 |
| S-5 Bundles | 03 sections 5, 12.5; 04 section 8; 06 section 4 |
| S-6 Use my location | 03 section 7, 05 section 10 |
| O-1 to O-8 | 03 (header switcher, home hero, fit warnings, stock states, dashboard, AI describe, coupons and wishlist, assistant), 05, 06 |

### Test plan mapped to the design

| Test | Behaviour defined in |
| --- | --- |
| T-1, T-2 | 05 section 7 (fit rules); 06 section 3 (data that makes it demonstrable) |
| T-3 | 05 section 6 steps 8 to 11 |
| T-4 | 05 (admin product routes); 03 section 12.3 |
| T-5 | 05 section 6 step 2; 03 section 7 (empty cart state) |
| T-6 | 05 (cart routes, quantity capped at stock) |
| T-7 | 02 sections 1 and 7; 05 section 2 (`requireAdmin`) |
| T-8 | 02 sections 1 and 7; 05 (orders routes) |
| T-9 | 02 section 7; 03 section 4 |
| T-10 | 05 (signup 409) |
| T-11 | 05 section 5 (validation); 04 section 3 (CHECK constraints) |
| T-12 | 05 section 8 |
| T-13 | 05 section 9 (fit checker failure) |
| T-14 | 05 section 10; 03 section 7 |

## 3. Accessibility review

### Measured contrast (WCAG 2.x)

| Pair | Ratio | Needs | Result |
| --- | --- | --- | --- |
| Foreground on background / surface / raised | 17.6 / 16.1 / 14.6 | 4.5 | Pass |
| Muted text on background / surface / raised | 8.1 / 7.4 / 6.7 | 4.5 | Pass |
| Accent text on background / surface / raised | 6.7 / 6.1 / 5.6 | 4.5 | Pass |
| Dark text on accent button | 6.7 | 4.5 | Pass |
| Success on surface | 7.4 | 4.5 | Pass |
| Warning on surface | 9.9 | 4.5 | Pass |
| Danger `#EF4444` on surface / raised (original) | 4.7 / 4.2 | 4.5 | Fail on raised |
| Danger `#F87171` (new) on surface | 6.4 | 4.5 | Pass |
| Focus ring on background / surface | 7.9 / 7.3 | 3 | Pass |
| Border `#2C3036` on background / surface (original, used for inputs) | 1.45 / 1.33 | 3 for controls | Fail |
| Input border `#6B717A` (new) on background / surface | 3.9 / 3.6 | 3 | Pass |

Fixes applied to `01-brand-and-theme.md`: danger lightened to `#F87171`; new `--input-border` token for control outlines; `--border` kept for decorative dividers only.

### Requirements added to the build rules (carried to `CLAUDE.md` in task 8)

| Requirement | Why |
| --- | --- |
| `lang="en"` on the page and a unique `<title>` per page | Screen readers and tabs |
| "Skip to content" link as the first focusable element | Keyboard users |
| Toasts and form error summaries announced with `aria-live` | Screen readers hear "Added to cart" and errors |
| Dialogs, sheets and drawers trap focus and return focus on close | Filters sheet, mobile menu, review form |
| Star rating built as a radio group (arrow keys work, labelled "1 of 5 stars") | Keyboard operation |
| Product images get alt text `{name} ({category})`; decorative icons get `aria-hidden` | PRD section 10 |
| Fit tag and status badges always carry text, not colour only | Already in `01` section 8 |
| Touch targets of at least 44 px and visible focus ring on every control | Already in `01` section 8 |

## 4. Responsiveness review

| Area | Finding | Action |
| --- | --- | --- |
| Header at 375 px | Menu, logo, vehicle chip and cart on one row is tight | The chip shows only the type icon and model, truncated to about 120 px; the full vehicle shows in the switcher menu. Check at 320 px in Phase 5 |
| Catalogue | Two-column cards at 375 px with a bottom-sheet filter | Fine |
| Product page | Sticky bar with price and Add to cart | Fine; keep the bar clear of the toast area |
| Cart and checkout | Summary becomes a bottom bar and an accordion | Fine |
| Admin tables | Wireframes mention cards for products and orders only | Rule: every admin list (products, vehicles, bundles, orders, coupons) becomes cards below 768 px |
| Long names and lists | Product names clamp to 2 lines; vehicle lists scroll inside the page rather than widen it | Add to build rules |
| Images | 4:3 with `next/image`, sized per breakpoint | Fine |

## 5. Consistency review

| Check | Result |
| --- | --- |
| Routes in `02` match screens in `03` and routes in `05` | Consistent |
| Tables in `04` match the table lists in `05` and the seed order in `06` | Consistent after adding `cart_bundles` |
| Fit definition identical in `04`, `05` and `06` | Consistent |
| Page size, price format, status names across files | Consistent (12 per page, `Rs 1,499`, placed/shipped/delivered) |
| Order number format | `GG-` + (1000 + id), used in `03` and `05` |
| Seed counts quoted in `06` match its tables | 14 vehicle rows, 33 products (8 + 8 + 9 + 8), 3 bundles, 7 orders |

## 6. Findings log

| ID | Area | Finding | Severity | Action | Status |
| --- | --- | --- | --- | --- | --- |
| F-01 | Accessibility | Input and control borders were 1.3 to 1.5:1 against the background (needs 3:1) | High | Added `--input-border` token | Fixed |
| F-02 | Accessibility | Danger red on the raised surface was 4.2:1 | Medium | Lightened `--danger` to `#F87171` | Fixed |
| F-03 | Design | Cart and checkout wireframes did not show bundle grouping or the bundle saving row | Medium | Notes added to both wireframes | Fixed |
| F-04 | Design | `01` claimed contrast passes without measuring | Low | Replaced with measured results and a reference to this file | Fixed |
| F-05 | Accessibility | Missing build rules (skip link, titles, aria-live, focus handling, keyboard star rating) | Medium | Listed in section 3; copy into `CLAUDE.md` | Carried to task 8 |
| F-06 | Responsive | Tight header at 375 px | Low | Chip truncation rule in section 4 | Carried to Phase 2 and Phase 5 |
| F-07 | Responsive | Admin list-to-card rule only partly specified | Low | Rule in section 4 | Carried to Phase 2 |
| F-08 | Flow | Logged-out Add to cart from a catalogue card: where to return | Low | Return to the page where the shopper clicked, filters kept; the item is not added automatically after login | Carried to Phase 2 |
| F-09 | Data | "Today" for the installation date: the host runs in UTC, shoppers are in India | Low | Compute "today" in `Asia/Kolkata` on the server; store the date only | Carried to Phase 3 |
| F-10 | Security | In-memory rate limits reset on serverless cold starts, so AI routes can still be hammered | Medium | Accept for the demo; also cap AI output length and set a provider-side spending limit; revisit if abuse appears | Carried to Phase 3 |
| F-11 | Build note | `/error` and `/not-found` in the sitemap are Next special files, not routes | Low | Implement as `error.tsx` and `not-found.tsx` | Carried to Phase 1 |
| F-12 | Decision | PRD journey step 6 puts installation before checkout; the designs put it in checkout only | Medium | Recommend keeping it in checkout (one place, one order summary) | Needs decision |
| F-13 | Decision | PRD success measure says "12 core features (8 core + 4 GearGarage-specific)" but section 5 defines 10 (FR-1 to FR-10) | Low | Recommend changing the PRD figure to "10 of 10" (or defining the extra two) | Needs decision |
| F-14 | Decision | The public demo admin login stays valid on a public site | Medium | Rotate or remove after the demo (`06` section 5) | Needs confirmation |
| F-15 | Decision | Deviations from the PRD collected across files (section 7) | Medium | Approve or reject each | Needs decision |
| F-16 | Decision | Demo passwords are only 6 characters or more, per the PRD | Low | Keep the PRD rule; use a longer password for the admin demo login | Needs confirmation |
| F-17 | Coverage | FR-6 was only referenced as a range in the wireframes | Low | Mapped explicitly in section 2 | Fixed |

## 7. Decisions needed from you

Answer: the user approved all 11 recommendations. The PRD was updated to match (10 of 10 core features, installation chosen at checkout, the two new tables, `DIRECT_URL` and `AI_PROVIDER`).

| # | Decision | Recommendation |
| --- | --- | --- |
| 1 | Installation chosen in checkout only (F-12) | Yes |
| 2 | Update the PRD "12 of 12" core-features figure (F-13) | Change to 10 of 10 |
| 3 | Optional `AI_PROVIDER` env variable (`05`) | Yes |
| 4 | `DIRECT_URL` env variable for Prisma migrations on Supabase (`04`) | Yes |
| 5 | New tables `notify_requests` and `cart_bundles`, and `products.updated_at` (`04`) | Yes |
| 6 | Category as a fixed enum (`04`) | Yes |
| 7 | Reviews open to buyers in any order status (`05`) | Yes; alternative is delivered only |
| 8 | Server overrides an AI answer that contradicts the fit rule (`05`) | Yes |
| 9 | Installation fee once per order; forward-only order status (`05`) | Yes |
| 10 | Product images stored in `public/products/` (`06`) | Yes |
| 11 | Demo admin account rotated or removed after the demo (F-14) | Yes |

## 8. Sign-off checklist for Phase 0 design

- [x] Every PRD requirement has a design
- [x] Contrast measured and failures fixed
- [x] Mobile and desktop reviewed
- [x] Files cross-checked for contradictions
- [x] Decisions in section 7 answered
- [ ] `PLAN.md` and `CLAUDE.md` written (task 8)
