// Re-runnable demo data reset. Run with `npm run seed`.
// It deletes every row in one transaction, re-inserts the demo data with fixed ids, resets the id
// sequences, and runs the self-checks from docs/design/06-assets-and-seed-plan.md before committing.
//
// This script builds its own Prisma client instead of importing lib/db.ts: that file imports
// `server-only` (which throws outside Next.js) and uses the pooled URL, which is wrong for a long
// transaction. It connects with DIRECT_URL.

import "dotenv/config"

import fs from "node:fs"
import path from "node:path"

import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"

import { PrismaClient } from "../generated/prisma/client"
import {
  DEMO_ADMIN_PASSWORD,
  DEMO_USER_PASSWORD,
  INSTALLATION_FEE,
  INSTALL_DAYS_AHEAD,
  addresses,
  bundles,
  coupons,
  orders,
  products,
  reviewSummaries,
  reviews,
  users,
  vehicles,
} from "./seed-data"

const DAY_MS = 24 * 60 * 60 * 1000
const BCRYPT_COST = 10
const TRANSACTION_TIMEOUT_MS = 120_000
const LOW_STOCK_LIMIT = 5
const MIN_VEHICLE_MODELS = 10
const MIN_PRODUCTS = 30

// Tables with a serial id: the sequence must continue after the fixed ids we insert.
const SERIAL_TABLES = ["users", "vehicles", "products", "orders", "order_items", "reviews", "bundles", "coupons"]

function fail(message: string): never {
  throw new Error(`Seed check failed: ${message}`)
}

// "Today" in India, as a date at midnight UTC (the install_date column is a date).
function todayInKolkata(): Date {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
  return new Date(`${parts}T00:00:00.000Z`)
}

async function main() {
  const allowReset = process.argv.includes("--reset")
  if (process.env.NODE_ENV === "production" && !allowReset) {
    console.error("Refusing to seed with NODE_ENV=production. This wipes all data; pass --reset to confirm.")
    process.exit(1)
  }

  const connectionString = process.env.DIRECT_URL
  if (!connectionString) {
    console.error("DIRECT_URL is not set. Copy .env.example to .env and fill it in.")
    process.exit(1)
  }

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
  const now = Date.now()
  const daysAgo = (n: number) => new Date(now - n * DAY_MS)
  const vehicleIdByCode = new Map<string, number>(vehicles.map((v) => [v.code, v.id]))
  const productById = new Map(products.map((p) => [p.id, p]))

  try {
    const userHash = bcrypt.hashSync(DEMO_USER_PASSWORD, BCRYPT_COST)
    const adminHash = bcrypt.hashSync(DEMO_ADMIN_PASSWORD, BCRYPT_COST)

    await db.$transaction(
      async (tx) => {
        // 1. Reset: children before parents.
        await tx.cartBundle.deleteMany()
        await tx.cartItem.deleteMany()
        await tx.wishlistItem.deleteMany()
        await tx.notifyRequest.deleteMany()
        await tx.reviewSummary.deleteMany()
        await tx.review.deleteMany()
        await tx.orderItem.deleteMany()
        await tx.order.deleteMany()
        await tx.coupon.deleteMany()
        await tx.bundleItem.deleteMany()
        await tx.bundle.deleteMany()
        await tx.productFit.deleteMany()
        await tx.product.deleteMany()
        await tx.userVehicle.deleteMany()
        await tx.vehicle.deleteMany()
        await tx.user.deleteMany()

        // 2. Insert in the order from the design file.
        await tx.vehicle.createMany({
          data: vehicles.map(({ id, type, brand, model, year }) => ({ id, type, brand, model, year })),
        })

        await tx.user.createMany({
          data: users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            passwordHash: u.role === "admin" ? adminHash : userHash,
            createdAt: daysAgo(60),
          })),
        })

        await tx.userVehicle.createMany({
          data: users.flatMap((u) =>
            u.garage.map((code, index) => ({
              userId: u.id,
              vehicleId: vehicleIdByCode.get(code) ?? fail(`unknown vehicle ${code}`),
              isActive: index === 0,
              createdAt: daysAgo(20 - index), // distinct, so garage order is stable
            })),
          ),
        })

        await tx.product.createMany({
          data: products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.price,
            stock: p.stock,
            imageUrl: `/products/${p.image}`,
            description: p.description,
            isUniversal: p.universal === true,
          })),
        })

        await tx.productFit.createMany({
          data: products.flatMap((p) =>
            p.fits.map((code) => ({
              productId: p.id,
              vehicleId: vehicleIdByCode.get(code) ?? fail(`unknown vehicle ${code} on product ${p.id}`),
            })),
          ),
        })

        await tx.bundle.createMany({
          data: bundles.map((b) => ({ id: b.id, name: b.name, bundlePrice: b.price })),
        })
        await tx.bundleItem.createMany({
          data: bundles.flatMap((b) => b.items.map((productId) => ({ bundleId: b.id, productId, quantity: 1 }))),
        })

        await tx.coupon.createMany({
          data: coupons.map((c) => ({
            id: c.id,
            code: c.code,
            percentOff: c.percentOff,
            amountOff: c.amountOff,
            minOrder: c.minOrder,
            expiresAt: new Date(now + c.expiresInDays * DAY_MS),
            oneUsePerUser: true,
          })),
        })

        const installDate = new Date(todayInKolkata().getTime() + INSTALL_DAYS_AHEAD * DAY_MS)
        let orderItemId = 1
        for (const o of orders) {
          const address = addresses[o.userId] ?? fail(`no address for user ${o.userId}`)
          const buyer = users.find((u) => u.id === o.userId) ?? fail(`unknown user ${o.userId}`)
          const subtotal = o.items.reduce(
            (sum, i) => sum + (productById.get(i.productId) ?? fail(`unknown product ${i.productId}`)).price * i.quantity,
            0,
          )
          const installationFee = o.installation ? INSTALLATION_FEE : 0
          await tx.order.create({
            data: {
              id: o.id,
              userId: o.userId,
              subtotal,
              installationFee,
              discount: 0,
              total: subtotal + installationFee,
              status: o.status,
              name: buyer.name,
              ...address,
              paymentRef: `DEMO-${String(1000 + o.id)}`,
              installDate: o.installation ? installDate : null,
              createdAt: daysAgo(o.daysAgo),
            },
          })
          await tx.orderItem.createMany({
            data: o.items.map((i) => ({
              id: orderItemId++,
              orderId: o.id,
              productId: i.productId,
              quantity: i.quantity,
              priceAtPurchase: (productById.get(i.productId) ?? fail("product")).price,
            })),
          })
        }

        await tx.review.createMany({
          data: reviews.map((r) => ({
            id: r.id,
            productId: r.productId,
            userId: r.userId,
            rating: r.rating,
            text: r.text,
            createdAt: daysAgo(r.daysAgo),
          })),
        })
        await tx.reviewSummary.createMany({
          data: reviewSummaries.map((s) => ({
            productId: s.productId,
            summary: s.summary,
            tags: s.tags,
            reviewCountAtGeneration: s.reviewCount,
          })),
        })

        // 3. Continue the id sequences after the fixed ids. Table names come from the constant above.
        for (const table of SERIAL_TABLES) {
          await tx.$executeRawUnsafe(
            `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), (SELECT COALESCE(MAX(id), 1) FROM "${table}"))`,
          )
        }

        // 4. Self-checks. Any failure throws and rolls everything back.
        await runChecks(tx)
      },
      { timeout: TRANSACTION_TIMEOUT_MS, maxWait: TRANSACTION_TIMEOUT_MS },
    )

    const counts = {
      vehicles: await db.vehicle.count(),
      products: await db.product.count(),
      productFits: await db.productFit.count(),
      bundles: await db.bundle.count(),
      users: await db.user.count(),
      orders: await db.order.count(),
      reviews: await db.review.count(),
      summaries: await db.reviewSummary.count(),
      coupons: await db.coupon.count(),
    }
    console.log("Seed complete:", JSON.stringify(counts))
  } finally {
    await db.$disconnect()
  }
}

type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0]

async function runChecks(tx: Tx) {
  // 1. Enough vehicle models and products.
  const models = await tx.vehicle.findMany({ select: { brand: true, model: true }, distinct: ["brand", "model"] })
  if (models.length < MIN_VEHICLE_MODELS) fail(`only ${models.length} vehicle models`)
  const productCount = await tx.product.count()
  if (productCount < MIN_PRODUCTS) fail(`only ${productCount} products`)

  // 2. Universal products have no fit rows; every other product has at least one.
  const all = await tx.product.findMany({ select: { id: true, isUniversal: true, _count: { select: { fits: true } } } })
  for (const p of all) {
    if (p.isUniversal && p._count.fits > 0) fail(`universal product ${p.id} has fit rows`)
    if (!p.isUniversal && p._count.fits === 0) fail(`product ${p.id} has no fit rows`)
  }

  // 3. Every vehicle has at least one specific (non-universal) product.
  const vehicleRows = await tx.vehicle.findMany({ select: { id: true, _count: { select: { productFits: true } } } })
  for (const v of vehicleRows) if (v._count.productFits === 0) fail(`vehicle ${v.id} has no fitting product`)

  // 4. Stock cases for the low and out-of-stock states.
  const outOfStock = await tx.product.count({ where: { stock: 0 } })
  const lowStock = await tx.product.count({ where: { stock: { lte: LOW_STOCK_LIMIT } } })
  if (outOfStock < 1) fail("no out-of-stock product")
  if (lowStock < 3) fail("fewer than three low-stock products")

  // 5. The scooter cover fits only the Activa.
  const scooter = await tx.productFit.findMany({ where: { productId: 6 }, include: { vehicle: true } })
  if (scooter.length !== 1 || scooter[0].vehicle.model !== "Activa 6G") fail("product 6 must fit only the Activa 6G")

  // 6. Every bundle is cheaper than buying its items separately.
  const bundleRows = await tx.bundle.findMany({ include: { items: { include: { product: true } } } })
  for (const b of bundleRows) {
    const total = b.items.reduce((sum, i) => sum + i.product.price * i.quantity, 0)
    if (total <= b.bundlePrice) fail(`bundle ${b.id} costs ${b.bundlePrice} but its items total ${total}`)
  }

  // 7. Every review author has an order containing that product.
  const reviewRows = await tx.review.findMany()
  for (const r of reviewRows) {
    const bought = await tx.orderItem.count({ where: { productId: r.productId, order: { userId: r.userId } } })
    if (bought === 0) fail(`review ${r.id} is by a user who never bought product ${r.productId}`)
  }

  // 8. Every image resolves: a file under public/ for local paths, HTTP 200 for https URLs.
  const images = await tx.product.findMany({ select: { id: true, imageUrl: true } })
  for (const p of images) {
    if (p.imageUrl.startsWith("/")) {
      if (!fs.existsSync(path.join(process.cwd(), "public", p.imageUrl))) fail(`image missing for product ${p.id}: ${p.imageUrl}`)
    } else {
      const res = await fetch(p.imageUrl, { method: "HEAD" })
      if (!res.ok) fail(`image for product ${p.id} answered ${res.status}`)
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
