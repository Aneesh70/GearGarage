# 04 Data model

Status: draft for review. Covers PRD sections 7 and 9 and the Phase 0 data tasks in `TODO.md`. The Prisma block below is a draft; the working file `prisma/schema.prisma` is created in Phase 1 from it.

Key decision (from the PRD): fit is a many-to-many table `product_fits`, not a text column. "Does this product fit this vehicle?" is a join, and the admin edits fits as rows.

## 1. ER diagram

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
        int user_id PK
        int vehicle_id PK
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
    }
    product_fits {
        int product_id PK
        int vehicle_id PK
    }
    cart_items {
        int id PK
        int user_id
        int product_id
        int quantity
    }
    orders {
        int id PK
        int user_id
        int subtotal
        int installation_fee
        int discount
        int total
        enum status
        string payment_ref
        date install_date
    }
    order_items {
        int id PK
        int order_id
        int product_id
        int quantity
        int price_at_purchase
    }
    reviews {
        int id PK
        int product_id
        int user_id
        int rating
        string text
    }
    review_summaries {
        int product_id PK
        string summary
        string tags
        int review_count_at_generation
    }
    bundles {
        int id PK
        string name
        int bundle_price
        bool is_active
    }
    bundle_items {
        int bundle_id PK
        int product_id PK
        int quantity
    }
    coupons {
        int id PK
        string code UK
        int percent_off
        int amount_off
        int min_order
        datetime expires_at
    }
    wishlist_items {
        int user_id PK
        int product_id PK
    }
    notify_requests {
        int user_id PK
        int product_id PK
    }
    cart_bundles {
        int user_id PK
        int bundle_id PK
        int quantity
    }
```

## 2. Prisma schema draft

```prisma
// Built with Prisma 7 (step 1.3). In Prisma 7 the schema has no connection URLs:
//   - the CLI (migrate) reads DIRECT_URL (non-pooled) from prisma.config.ts
//   - the app reads DATABASE_URL (pooled) in lib/db.ts through the @prisma/adapter-pg driver adapter
generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}

datasource db {
  provider = "postgresql"
}

enum Role {
  user
  admin
}

enum VehicleType {
  car
  bike
}

enum Category {
  covers
  lights
  mats
  phone_mounts
}

enum OrderStatus {
  placed
  shipped
  delivered
}

model User {
  id           Int      @id @default(autoincrement())
  name         String
  email        String   @unique
  passwordHash String   @map("password_hash")
  role         Role     @default(user)
  createdAt    DateTime @default(now()) @map("created_at")

  vehicles       UserVehicle[]
  cartItems      CartItem[]
  orders         Order[]
  reviews        Review[]
  wishlistItems  WishlistItem[]
  notifyRequests NotifyRequest[]
  cartBundles    CartBundle[]

  @@map("users")
}

model Vehicle {
  id    Int         @id @default(autoincrement())
  type  VehicleType
  brand String
  model String
  year  Int

  userVehicles UserVehicle[]
  productFits  ProductFit[]

  @@unique([type, brand, model, year])
  @@index([type, brand, model])
  @@map("vehicles")
}

model UserVehicle {
  userId    Int     @map("user_id")
  vehicleId Int     @map("vehicle_id")
  isActive  Boolean  @default(false) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at") // order of the garage; "most recent" on removal

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  vehicle Vehicle @relation(fields: [vehicleId], references: [id], onDelete: Restrict)

  @@id([userId, vehicleId])
  @@map("user_vehicles")
}

model Product {
  id          Int      @id @default(autoincrement())
  name        String
  category    Category
  price       Int      // whole rupees
  stock       Int
  imageUrl    String   @map("image_url")
  description String
  isUniversal Boolean  @default(false) @map("is_universal")
  isActive    Boolean  @default(true) @map("is_active")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  fits           ProductFit[]
  cartItems      CartItem[]
  orderItems     OrderItem[]
  reviews        Review[]
  summary        ReviewSummary?
  bundleItems    BundleItem[]
  wishlistItems  WishlistItem[]
  notifyRequests NotifyRequest[]

  @@index([category, isActive])
  @@index([createdAt])
  @@map("products")
}

model ProductFit {
  productId Int @map("product_id")
  vehicleId Int @map("vehicle_id")

  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  vehicle Vehicle @relation(fields: [vehicleId], references: [id], onDelete: Cascade)

  @@id([productId, vehicleId])
  @@index([vehicleId])
  @@map("product_fits")
}

model CartItem {
  id        Int @id @default(autoincrement())
  userId    Int @map("user_id")
  productId Int @map("product_id")
  quantity  Int

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@unique([userId, productId])
  @@map("cart_items")
}

// Remembers which bundles were added so checkout can apply the bundle saving (see section 8)
model CartBundle {
  userId   Int @map("user_id")
  bundleId Int @map("bundle_id")
  quantity Int @default(1)

  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  bundle Bundle @relation(fields: [bundleId], references: [id], onDelete: Cascade)

  @@id([userId, bundleId])
  @@map("cart_bundles")
}

model Order {
  id              Int         @id @default(autoincrement())
  userId          Int         @map("user_id")
  subtotal        Int
  installationFee Int         @default(0) @map("installation_fee")
  discount        Int         @default(0)
  total           Int
  status          OrderStatus @default(placed)
  name            String
  phone           String
  address         String
  city            String
  pincode         String
  paymentRef      String      @map("payment_ref")
  installDate     DateTime?   @map("install_date") @db.Date
  couponId        Int?        @map("coupon_id")
  createdAt       DateTime    @default(now()) @map("created_at")

  user   User        @relation(fields: [userId], references: [id], onDelete: Restrict)
  coupon Coupon?     @relation(fields: [couponId], references: [id], onDelete: SetNull)
  items  OrderItem[]

  @@index([userId, createdAt])
  @@index([status])
  @@map("orders")
}

model OrderItem {
  id              Int @id @default(autoincrement())
  orderId         Int @map("order_id")
  productId       Int @map("product_id")
  quantity        Int
  priceAtPurchase Int @map("price_at_purchase")

  order   Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product Product @relation(fields: [productId], references: [id], onDelete: Restrict)

  @@index([orderId])
  @@index([productId])
  @@map("order_items")
}

model Review {
  id        Int      @id @default(autoincrement())
  productId Int      @map("product_id")
  userId    Int      @map("user_id")
  rating    Int
  text      String
  createdAt DateTime @default(now()) @map("created_at")

  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([productId, userId])
  @@index([productId, createdAt])
  @@map("reviews")
}

model ReviewSummary {
  productId                Int      @id @map("product_id")
  summary                  String
  tags                     String[]
  reviewCountAtGeneration  Int      @map("review_count_at_generation")
  updatedAt                DateTime @updatedAt @map("updated_at")

  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@map("review_summaries")
}

model Bundle {
  id          Int     @id @default(autoincrement())
  name        String
  bundlePrice Int     @map("bundle_price")
  isActive    Boolean @default(true) @map("is_active")

  items       BundleItem[]
  cartBundles CartBundle[]

  @@map("bundles")
}

model BundleItem {
  bundleId  Int @map("bundle_id")
  productId Int @map("product_id")
  quantity  Int @default(1)

  bundle  Bundle  @relation(fields: [bundleId], references: [id], onDelete: Cascade)
  product Product @relation(fields: [productId], references: [id], onDelete: Restrict)

  @@id([bundleId, productId])
  @@map("bundle_items")
}

// Enhancement tables (O-7)
model Coupon {
  id            Int      @id @default(autoincrement())
  code          String   @unique
  percentOff    Int?     @map("percent_off")
  amountOff     Int?     @map("amount_off")
  minOrder      Int      @default(0) @map("min_order")
  expiresAt     DateTime @map("expires_at")
  oneUsePerUser Boolean  @default(true) @map("one_use_per_user")

  orders Order[]

  @@map("coupons")
}

model WishlistItem {
  userId    Int @map("user_id")
  productId Int @map("product_id")

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@id([userId, productId])
  @@map("wishlist_items")
}

model NotifyRequest {
  userId    Int @map("user_id")
  productId Int @map("product_id")

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@id([userId, productId])
  @@map("notify_requests")
}
```

## 3. Constraints Prisma cannot express (added as raw SQL in the first migration)

| Constraint | SQL idea | Why |
| --- | --- | --- |
| Price above zero | `CHECK (price > 0)` on `products`, `bundles.bundle_price` | Second line of defence behind server validation (T-11) |
| Stock not negative | `CHECK (stock >= 0)` on `products` | Prevents overselling even if app code is wrong |
| Cart quantity at least 1 | `CHECK (quantity >= 1)` on `cart_items`, `cart_bundles`, `bundle_items`, `order_items` | FR-7 |
| Rating 1 to 5 | `CHECK (rating BETWEEN 1 AND 5)` on `reviews` | S-3 |
| One active vehicle per user | Partial unique index on `user_vehicles (user_id) WHERE is_active` | FR-2, O-1 |
| Coupon has one discount type | `CHECK ((percent_off IS NULL) <> (amount_off IS NULL))` | O-7 |

## 4. Rules baked into the schema

| Rule | How it is enforced |
| --- | --- |
| Order history never changes | `order_items.price_at_purchase` stores the price at checkout; later price edits do not touch it |
| Stock changes only at checkout | Reduced inside the checkout transaction with a guarded update (`stock >= quantity`), so two buyers cannot oversell |
| Products with orders are never removed | `order_items.product_id` uses `Restrict`; admin delete sets `is_active = false` instead |
| User data disappears with the user, orders do not | Cart, garage, wishlist and reviews cascade on user delete; `orders.user_id` uses `Restrict` |
| One review per buyer per product | Unique `(product_id, user_id)`; buyer check is made in server code against `orders` and `order_items` |
| One cart row per product per user | Unique `(user_id, product_id)`; adding again raises quantity |
| Duplicate vehicles blocked | Unique `(type, brand, model, year)` on `vehicles` |
| Roles | Only `user` and `admin`; sign-up always writes `user`; admin accounts come from the seed script |
| Money | Whole rupees stored as integers; formatted as `Rs 1,499` in the UI only |

## 5. Which table changes on each action (demo aid)

| Action | Writes to |
| --- | --- |
| Sign up | `users` |
| Save or switch vehicle | `user_vehicles` |
| Add to cart, change quantity | `cart_items` |
| Add bundle to cart | `cart_items`, `cart_bundles` |
| Place order | `orders`, `order_items`, `products.stock`, `cart_items` and `cart_bundles` (cleared), `coupons` link if used |
| Admin adds product | `products`, `product_fits` |
| Admin changes order status | `orders.status` |
| Post a review | `reviews`, then `review_summaries` at 3 or more reviews |
| Create bundle | `bundles`, `bundle_items` |
| Wishlist, Notify me | `wishlist_items`, `notify_requests` |

## 6. Indexes

| Index | Serves |
| --- | --- |
| `products (category, is_active)` | Catalogue filter |
| `products (created_at)` | "Newest" sort |
| `product_fits (vehicle_id)` | "Fits my vehicle only" join |
| `vehicles (type, brand, model)` | Cascading dropdowns |
| `orders (user_id, created_at)` | Order history |
| `reviews (product_id, created_at)` | Product reviews |

Keyword search (FR-4) uses a case-insensitive `contains` on name and description; with 30+ products no search index is needed.

## 7. Differences from PRD section 7 (flagged for approval)

| Change | Reason |
| --- | --- |
| New table `notify_requests` | The PRD lists "Notify me" (O-7) but gives no table for it |
| New table `cart_bundles` | Remembers added bundles so the bundle saving can be applied at checkout (section 8, approved) |
| `DIRECT_URL` environment variable | Supabase pooled connections need a direct URL for Prisma migrations; the PRD lists only `DATABASE_URL` |
| `products.updated_at` | Useful for admin lists and cache checks; harmless |
| `category` is an enum (covers, lights, mats, phone_mounts) | Keeps categories consistent; adding a category needs a migration. Alternative: plain text |

## 8. Decision (approved): how a bundle price reaches the order

Status: Option A approved by the user. `cart_bundles` is part of the schema above. The options considered are kept below for the record.

The PRD says adding a bundle to the cart adds its items (S-5), and that the shopper sees the saving. It does not say where the saving is applied. Options:

| Option | Description | Trade-off |
| --- | --- | --- |
| A (recommended) | Cart keeps normal item rows. A small `cart_bundles (user_id, bundle_id, quantity)` table remembers which bundles were added. At checkout the server re-checks that the bundle items are still in the cart and writes the saving into `orders.discount`. | One extra table; the order shows an honest "Bundle saving" line; no change to `cart_items` |
| B | Bundle items are added at normal price and no discount is applied | Simplest, but the bundle saving would be a lie |

Chosen: Option A.

## 9. Traceability

| PRD reference | Covered by |
| --- | --- |
| Section 7 tables and rules | Sections 1, 2, 4 |
| FR-2, FR-5 fit model | `user_vehicles`, `product_fits`, `products.is_universal` |
| FR-8 transaction and `price_at_purchase` | `orders`, `order_items`, section 4 |
| S-3, S-4, S-5 | `reviews`, `review_summaries`; `orders.installation_fee`, `install_date`; `bundles`, `bundle_items` |
| O-7 | `coupons`, `wishlist_items`, `notify_requests` |
| T-3, T-8, T-11, T-12 | Sections 3 and 4 |
