# GearGarage demo sheet

Live site: https://geargarage-omega.vercel.app (open in a private window). Logins are in the [README](../README.md#demo-logins).

## Before you start

- [ ] Two private windows: one for the shopper (`rohan@example.com`), one for the admin.
- [ ] Database viewer open (Supabase Table Editor, `products` and `orders`).
- [ ] GitHub repository (`CLAUDE.md`, `PLAN.md`, `logs/`) and the Vercel dashboard open.
- [ ] Ask one fit question to check the AI is answering.
- [ ] Screen share tested.

## Walkthrough

| # | Say or do | What it proves |
| --- | --- | --- |
| 1 | "A part only helps if it fits, so the store is built around your vehicle." | Purpose |
| 2a | Log in as Rohan. The header shows the Swift; the garage also has a bike. | Saved vehicles |
| 2b | Products, tick "Fits my vehicle only", apply. | Fit filter |
| 2c | Open `/products/3` (SUV Body Cover): no tag, "does not fit" notice. | Fit rule |
| 2d | Open `/products/1`, ask "Will this fit my 2022 Swift?" | AI answers from the fit list only |
| 2e | Note the stock of product 1 in the database, add to cart, check out (card `4111 1111 1111 1111`, any future expiry, any CVV). | Order flow, fake payment |
| 2f | Refresh the database: stock is lower. | Stock changes in the checkout transaction |
| 3 | As admin: add a product that fits the Swift, find it in the store, then show the dashboard and bundles. | Admin |
| 4 | As Rohan: type `/admin` (403). Open `/orders/1`, which is someone else's (not found). | The server decides |
| 5 | Show the review summary on `/products/17` and the `product_fits` table. | Data model |
| 6 | Show `PLAN.md`, `CLAUDE.md` and the two prompts below. | Build process |

If the AI shows "We could not check this right now", say: "The AI call has a 10 second limit; on failure the page keeps working." Then ask again.

## Tables and what changes them

| Table | What it holds | Changed by |
| --- | --- | --- |
| `users` | Accounts, password hash, role | Sign up |
| `vehicles` | Car and bike list by brand, model, year | Admin adds a vehicle |
| `user_vehicles` | Each shopper's garage and active vehicle | Save, switch or remove a vehicle; a visitor's choice is merged at sign up or log in |
| `products` | Price, stock, image, universal and active flags | Admin adds, edits, hides or deletes; checkout lowers stock |
| `product_fits` | Which product fits which vehicle | Admin saves a product |
| `cart_items` | Products in each cart | Add, change, remove; add or remove a bundle; checkout empties it |
| `cart_bundles` | Bundles in each cart, for the saving | Add or remove a bundle; checkout |
| `orders` | Totals, address, status, payment reference | Checkout creates; admin changes status |
| `order_items` | Lines with the price paid | Checkout |
| `reviews` | One rating and text per buyer per product | A buyer posts a review |
| `review_summaries` | Cached AI summary and tags | Rewritten after a new review, from 3 reviews up |
| `bundles` | Bundle name and price | Admin |
| `bundle_items` | Products in each bundle | Admin |
| `coupons` | Code, discount, minimum order, expiry | Admin adds or edits |
| `wishlist_items` | Saved products | Add to or remove from wishlist |
| `notify_requests` | Who wants to hear about restocked items | "Notify me" (nothing is emailed) |

There is no sessions table: the login is a signed httpOnly cookie.

## Server actions, one line each

Every write checks, in order: guard, validate, ownership or role, database, respond.

| Route under `/api` | What it does |
| --- | --- |
| `auth/signup`, `login`, `logout`, `me` | Create an account, start or end a session, say who is logged in |
| `vehicles`, `vehicle-choice` | List vehicles; remember a visitor's choice |
| `garage`, `garage/[vehicleId]` | List and save vehicles; set active or remove |
| `products`, `products/[id]` | Catalogue and one product |
| `products/[id]/reviews` | Post a review (buyers only) and refresh the summary |
| `cart`, `cart/[productId]` | Read and add; change quantity or remove |
| `cart/bundles`, `cart/bundles/[bundleId]`, `bundles` | Add or remove a bundle; list bundles |
| `coupons/validate` | Check a code and return the saving |
| `checkout` | One transaction: re-read prices and stock, create the order, lower stock, empty the cart |
| `orders`, `orders/[id]` | Your own orders only |
| `wishlist/[productId]`, `notify/[productId]` | Save a product; ask to be told |
| `ai/fit-check` | Yes or No from the fit list; the fit rule overrides the AI |
| `geocode` | Turn a location into city and pincode |
| `admin/products`, `vehicles`, `bundles`, `coupons` | Admin management |
| `admin/orders`, `admin/orders/[id]/status` | All orders; move the status forward |
| `admin/dashboard`, `admin/ai/describe` | Figures; draft a description |

## Two prompts to show

**One that worked:** step 3.1, "audit every admin page and API, private pages, `next` redirects". The audit ran 23 pages and 29 API calls as four kinds of user, and found that a visitor opening an admin sub-page was sent back to `/admin` after login instead of the page they asked for. The guard moved from the shared layout to each page, and a test now keeps it there (`AUDIT_LOG.md` A-194, A-195).

**One that failed:** "I am giving you the email of my GitHub which is connected to Supabase. You can take the access and do it by yourself." An email address gives no access, so Claude declined. Fix: the project was created in Supabase by hand, the connection strings went into the git-ignored `.env`, and the database password, which had been typed into chat, was reset (`AUDIT_LOG.md` A-074, A-077, A-080). The prompt is in the [second session log](../logs/session-2-2026-12-15.md).

**Lesson:** give the AI a clear, checkable task, and give access through configuration, never through chat.

## Questions you may get

- **Why is fit a table and not text?** A product fits many vehicles and a vehicle takes many products; `product_fits` can be filtered and checked.
- **What stops two people buying the last item?** The stock update only succeeds if `stock >= quantity`, inside the transaction.
- **Why does an order keep its own price?** `price_at_purchase` stops later price changes rewriting history.
- **Was the plan committed before the first build?** It was written first (`AUDIT_LOG.md` A-032, app created at A-036) but committed together with the app code.
- **Are the logs `/export` files?** No. They were made from the saved session records, with secrets and command output removed.
