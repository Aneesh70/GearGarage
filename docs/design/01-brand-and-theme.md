# 01 Brand and theme

Status: draft for review. Covers PRD section 10 (Design) and the Phase 0 brand tasks in `TODO.md`.

## 1. Brand

| Item | Decision |
| --- | --- |
| Name | GearGarage (written as one word, capital G twice) |
| Tagline | "Parts that fit your ride." |
| Voice | Plain, confident, helpful. Short sentences. Talks about "your vehicle", never jargon. |
| Logo concept | Wordmark "GearGarage" in the brand font, semibold. "Gear" in white, "Garage" in the accent colour. A small gear-and-garage-door icon sits to the left: a gear outline whose lower half is three horizontal slats. Works as a single-colour mark. |
| Favicon | The icon alone, accent colour on dark square, 32 px and 180 px versions. |
| Logo files (built in Phase 1) | `public/logo.svg` (wordmark), `public/icon.svg` (icon), `app/favicon.ico` |

Logo rules: minimum height 24 px; keep clear space equal to the height of the "G"; never stretch, rotate or recolour outside the tokens below.

## 2. Colour tokens

Dark neutral base with one bright accent (racing orange). Tokens are the single source for the Tailwind theme.

| Token | Hex | Use |
| --- | --- | --- |
| `--background` | `#0E0F11` | Page background |
| `--surface` | `#17191C` | Cards, header, panels |
| `--surface-raised` | `#1F2226` | Hover, dropdowns, dialogs |
| `--border` | `#2C3036` | Decorative dividers and card outlines only |
| `--input-border` | `#6B717A` | Borders of inputs, selects, checkboxes and other controls (needs 3:1) |
| `--foreground` | `#F4F5F6` | Primary text |
| `--muted-foreground` | `#A3A9B1` | Secondary text |
| `--accent` | `#FF6A00` | Primary buttons, links, active states, logo |
| `--accent-hover` | `#FF8533` | Accent hover |
| `--accent-foreground` | `#0E0F11` | Text on accent (dark, for contrast) |
| `--success` | `#2FBF71` | "Fits your vehicle" tag, success toasts |
| `--warning` | `#F5B83D` | Low stock, fit warning in cart |
| `--danger` | `#F87171` | Errors, out of stock, destructive actions |
| `--focus-ring` | `#FF8533` | Keyboard focus outline, 2 px |

Contrast targets (WCAG AA): 4.5:1 for text, 3:1 for control borders and focus rings. Measured ratios are in `07-design-review.md` (task 7); two tokens were adjusted after that check (`--danger` lightened, `--input-border` added). `--muted-foreground` is used only for secondary text.

Rule: one accent only. Status colours (success, warning, danger) appear only for status, never as decoration.

Dark theme only for the first release. A light theme is out of scope.

## 3. Typography

One font family: **Inter** (loaded through `next/font`, no external request at runtime).

| Style | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| Display | 40 / 48 px (28 / 36 on mobile) | 700 | Homepage hero |
| H1 | 30 / 38 px (24 / 32 mobile) | 700 | Page titles |
| H2 | 22 / 30 px | 600 | Section titles |
| H3 | 18 / 26 px | 600 | Card titles, panel titles |
| Body | 16 / 24 px | 400 | Default text |
| Small | 14 / 20 px | 400 | Secondary text, table cells |
| Caption | 12 / 16 px | 500 | Tags, badges, helper text |

Prices use tabular numbers and the format `Rs 1,499` (Indian grouping, no decimals unless needed).

## 4. Spacing, shape and motion

- Spacing scale: Tailwind default 4 px steps; page gutters 16 px mobile, 24 px tablet, 32 px desktop; content max width 1280 px.
- Radius: 8 px for cards and inputs, 9999 px for tags and chips.
- Elevation: borders instead of shadows; dialogs get a dark overlay at 60 percent.
- Breakpoints: mobile base (375 px), `md` 768 px, `lg` 1024 px, `xl` 1280 px.
- Motion: 150 ms ease for hover and focus, 200 ms for dialogs and drawers; respect `prefers-reduced-motion`.

## 5. Icons

`lucide-react` (ships with shadcn/ui). Stroke 1.75 px, size 20 px by default.

| Need | Icon |
| --- | --- |
| Cart | `ShoppingCart` |
| Account | `User` |
| Garage / vehicle | `Car`, `Bike` (chosen by vehicle type) |
| Search | `Search` |
| Filter | `SlidersHorizontal` |
| Fit tag | `CheckCircle2` |
| Does not fit / warning | `AlertTriangle` |
| Location | `MapPin` |
| Installation | `Wrench` |
| AI | `Sparkles` |
| Reviews | `Star` |
| Admin | `LayoutDashboard` |

## 6. Components (shadcn/ui)

Installed on demand in Phase 1 and later, only when a screen needs them.

| Component | Used for |
| --- | --- |
| `button` | All actions; variants: primary (accent), secondary, ghost, destructive |
| `input`, `label`, `textarea` | Forms with a label on every field |
| `select` | Vehicle dropdowns, sort, category |
| `checkbox`, `switch` | "Fits my vehicle only", installation option |
| `badge` | Fit tag, low-stock, order status |
| `card` | Product cards, order cards, dashboard tiles |
| `dialog`, `sheet` | Confirmations; mobile filter drawer |
| `dropdown-menu` | Account menu, vehicle switcher |
| `table` | Admin lists, order lines |
| `tabs` | Admin sections, product page reviews |
| `skeleton` | Loading states |
| `sonner` (toast) | "Added to cart" and other feedback |
| `form` (with React Hook Form and Zod) | Field-level error messages |
| `pagination` | Catalogue and admin lists |
| `separator`, `avatar`, `tooltip` | Layout and small details |

## 7. Component states and patterns

| Pattern | Rule |
| --- | --- |
| Fit tag | Green badge with check icon and the text "Fits your vehicle". Shown only when the product fits; no badge otherwise. |
| Does not fit notice | Amber banner on the product page: "This part does not fit your {vehicle}." |
| Stock | "In stock", amber "Only N left" (N 5 or fewer), red "Out of stock" with Add to cart disabled. |
| Order status | Placed (neutral), Shipped (accent), Delivered (success) badges. |
| Buttons | One primary button per view area; disabled state at 50 percent opacity with a visible reason nearby. |
| Forms | Label above field, error text below in danger colour with an icon, never colour alone. |
| Empty states | Icon, one-line message, one action (for example "Your cart is empty. Find parts for your Swift"). |
| Loading | Skeletons that match the final layout; spinner only inside buttons. |
| Toasts | Bottom right on desktop, bottom centre on mobile; 4 s, dismissible. |

## 8. Accessibility baseline

- Every form field has a visible label; errors are linked with `aria-describedby`.
- Alt text on every product image (product name plus category).
- Visible focus ring on all interactive elements; full keyboard operation for menus, dialogs and the vehicle switcher.
- Touch targets at least 44 px on mobile.
- Colour is never the only signal (icons and text accompany every status colour).

## 9. Traceability

| PRD reference | Covered by |
| --- | --- |
| Section 10 Design (brand, theme, one font, product cards, Indian price format) | Sections 1 to 4 |
| Section 10 Usability states | Section 7 |
| Section 10 Accessibility | Sections 2 and 8 |
| FR-5 fit tag, O-4 stock states | Section 7 |
| `TODO.md` Phase 0 brand and visual system tasks | Sections 1 to 6 |
