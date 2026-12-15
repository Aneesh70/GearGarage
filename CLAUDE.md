# CLAUDE.md

Instructions for Claude Code working on GearGarage, an online store for car and bike accessories where every part is matched to the shopper's saved vehicle. Read this file at the start of every session.

## Source of truth

| What | Where |
| --- | --- |
| Product requirements | `GearGarage PRD.md` |
| Task list and progress | `TODO.md` (tick boxes only after the user approves the work) |
| Build steps, one prompt each | `PLAN.md` |
| Design files | `docs/design/01` to `07` (brand, sitemap and access, wireframes, data model, server actions and fit logic, assets and seed, design review) |
| Record of every decision and change | `AUDIT_LOG.md` |
| Next.js version notes (this is Next.js 16, which differs from older versions) | `AGENTS.md` and the docs in `node_modules/next/dist/docs/`; read the relevant guide before writing Next.js code |

If a design file and the PRD disagree, stop and ask. Do not guess.

## Working rules

1. **Audit log.** Every decision and every change (create, edit, delete, rename, state-changing command, external service call) gets a new row in `AUDIT_LOG.md` in the same turn. Rows are append-only; fix a mistake with a new row that references the old ID. Never put secrets or personal data in it.
2. **One step at a time.** Do the single step named in the prompt, from `PLAN.md`. Stop and show the result. Do not start the next step.
3. **Plan first for non-trivial work.** Use plan mode for anything that touches several files or makes a design choice.
4. **Do not commit or push unless the user asks.** Commit messages are one line plus the attribution lines given by the session.
5. **No scope creep.** Tier 2 starts only after the core acceptance checks (T-1 to T-4) pass on the live URL; Tier 3 only after Tier 2. Out of scope: real payments, shipping, email or SMS, returns, multi-language, native apps.
6. **Keep explanations ready.** For each table and each server action, be able to say in one line what it does; the owner must explain the code in a demo.
7. **Report honestly.** If a test fails or a step was skipped, say so with the output.

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router, Turbopack) with TypeScript, strict mode. `cacheComponents` and `partialPrefetching` are switched off (decided in step 1.2), so pages that read cookies or the database render per request. `experimental.authInterrupts` is on: call `forbidden()` to show `app/forbidden.tsx` (the 403 page) and `notFound()` for the 404 |
| Styling | Tailwind CSS with shadcn/ui; tokens from `docs/design/01-brand-and-theme.md` (dark theme only, single accent) |
| Database | PostgreSQL on Supabase, accessed only through Prisma 7 with the `pg` driver adapter. `DATABASE_URL` is the pooled connection (port 6543) used by the app in `lib/db.ts`; `DIRECT_URL` is the non-pooled connection used by the Prisma CLI through `prisma.config.ts`. The generated client lives in `generated/prisma` (git-ignored, rebuilt by `postinstall`). Import the client only from `lib/db.ts`; the one exception is `prisma/seed.ts`, which builds its own client on `DIRECT_URL` (`lib/db.ts` imports `server-only` and uses the pooled URL) |
| Auth | Own code: bcrypt (the `bcryptjs` package, pure JavaScript) plus a signed httpOnly cookie (JWT, HS256) |
| Validation | Zod schemas in `lib/validation`, shared by forms and route handlers |
| Forms | React Hook Form with the Zod resolvers |
| AI | Claude or Gemini API, called only from server code in `lib/ai` |
| Hosting | Vercel |
| Tests | Vitest unit tests for `lib/fit` and `lib/pricing`; the PRD test plan (T-1 to T-14) is run by hand on the live URL |

Environment variables (names only; values live in `.env` locally and in the Vercel dashboard): `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `AI_API_KEY`, optional `AI_PROVIDER`. `.env` is git-ignored; `.env.example` lists the names with empty values.

## Folder structure

```
app/
  (shop)/            public and shopper pages: /, /products, /products/[id], /bundles, /garage, /cart, /checkout, /orders
  (auth)/            /login, /signup
  admin/             admin pages (guarded by requireAdmin)
  api/               route handlers: auth, garage, products, cart, checkout, orders, ai, geocode, admin
  error.tsx, not-found.tsx, forbidden page
components/
  ui/                shadcn/ui components
  shop/              cards, filters, header, vehicle switcher, cart lines
  admin/             admin forms and tables
lib/
  auth/              session, password, guards (getSessionUser, requireUser, requireAdmin)
  db.ts              single Prisma client
  fit.ts             fit logic (the only place that decides fit)
  pricing.ts         subtotal, bundle saving, coupon, installation fee, total
  ai/                provider wrapper, prompts, output parsing
  validation/        Zod schemas
  format.ts          rupee formatting (Rs 1,499), dates
  rate-limit.ts      simple per-IP limits
prisma/
  schema.prisma      the only schema file
  migrations/        includes the raw-SQL CHECK constraints and the partial unique index
  seed.ts            re-runnable reset (see docs/design/06)
public/products/     product images
docs/design/         design files
logs/                exported Claude Code sessions (keys removed)
PLAN.md  CLAUDE.md  README.md  TODO.md  AUDIT_LOG.md  GearGarage PRD.md
```

## Schema rules (details in `docs/design/04-data-model.md`)

- Fit is a many-to-many table `product_fits`. A product fits a vehicle if `is_universal` is true or a row links them. Never store fit as text.
- Prices are integer rupees. Format with `lib/format.ts` only.
- Orders store `price_at_purchase`; later price changes never rewrite history.
- Stock changes only inside the checkout transaction, with a guarded update (`stock >= quantity`).
- Products that have orders are hidden (`is_active = false`), never deleted.
- Order queries always filter by the logged-in user's id.
- CHECK constraints (price above 0, stock 0 or more, quantity 1 or more, rating 1 to 5) and the one-active-vehicle partial unique index live in the migration SQL.
- Schema changes go through Prisma migrations; never edit the live database by hand except through the seed script.

## Coding rules

- TypeScript strict; no `any` without a comment saying why.
- Pages read data through functions in `lib/` on the server; all changes go through route handlers under `app/api/`.
- Every route handler runs in this order: guard, validate, authorise (ownership or role), database work, respond. Use the shared error format and status codes from `docs/design/05-server-actions-and-fit-logic.md` (401, 403, 404, 409, 422, 429).
- Use Prisma queries only; no SQL built from strings (raw SQL only in migrations and the seed).
- Fit is computed only by `lib/fit.ts` (`getFitSet`, `fitState`, `fitsOnlyWhere`, `bundleFitState`). Do not re-implement it in components or routes.
- Pricing and totals are computed only by `lib/pricing.ts`. Never trust a price, total or role sent by the browser.
- Keep components small; no inline magic numbers (installation fee, page size and limits are named constants).
- Dates: the installation date is stored as a date; "today" is computed in `Asia/Kolkata` on the server.
- Names: files in kebab-case, components in PascalCase, database columns in snake_case (mapped in Prisma).
- Comments only where the reason is not obvious.

## Security rules

- The server decides. Hiding a link is never protection.
- Passwords are bcrypt hashes and are never logged or returned.
- `next` redirect targets must start with `/` and not `//`.
- Non-GET requests check the `Origin` header; the session cookie is httpOnly, `SameSite=Lax`, `Secure` in production.
- Card and UPI details are validated in the browser only; they are never sent to the server or stored. The server records only the method and a generated `payment_ref`.
- AI: the key is read only from the server environment; user text is passed to the model as data, never as instructions; outputs are parsed and validated; failures show a friendly fallback and never break the page. If the AI answer contradicts the fit rule, the fit rule wins.
- Secrets: never commit `.env`; never paste keys into chat, code, `logs/` or `AUDIT_LOG.md`. Before every push, search the repo and `logs/` for key, secret and password.

## UI and accessibility rules

- Use the tokens, type scale and patterns in `docs/design/01-brand-and-theme.md`; one accent colour only; status colours only for status.
- Screens follow `docs/design/03-wireframes.md`, including empty, loading and error states. Test at 375 px and desktop.
- Every form field has a visible label; errors appear next to the field and are linked with `aria-describedby`.
- `lang="en"` on the page, a unique `<title>` per page, and a "Skip to content" link first.
- Toasts and error summaries use `aria-live`. Dialogs, sheets and drawers trap focus and return it on close.
- The star rating is a radio group that works with the keyboard.
- Product images have alt text `{name} ({category})`; decorative icons are `aria-hidden`.
- Touch targets are at least 44 px; every interactive element has a visible focus ring; colour is never the only signal.
- Admin lists become cards below 768 px. Product names clamp to two lines.

## Commands (defined in Phase 1)

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` | Production build (must pass before every deploy) |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm run test` | Vitest unit tests |
| `npm run db:generate` | Regenerate the Prisma client after a schema change |
| `npm run db:migrate` | Apply committed migrations (`prisma migrate deploy`) |
| `npm run db:studio` | Open Prisma Studio |
| `npx prisma migrate dev --name <name>` | Create a new migration after a schema change (needs the database) |
| `npm run seed` | Reset and fill demo data (refuses to run in production without `--reset`) |

## Definition of done for a step

1. Behaviour matches the design file named in `PLAN.md`.
2. `npm run lint`, `npm run typecheck` and `npm run build` pass.
3. The named T-checks pass locally, then on the live URL in a private window after deploy.
4. `AUDIT_LOG.md` is updated; `TODO.md` is ticked only after the user approves.
5. One short note on what was decided and what the AI did is added to the phase notes in `PLAN.md`.
