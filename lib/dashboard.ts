import "server-only"

import { topSellers, type ProductSales } from "@/lib/dashboard-ranking"
import { db } from "@/lib/db"
import { LOW_STOCK_AT } from "@/lib/stock"

export type TopProduct = ProductSales & { name: string; isActive: boolean }
export type LowStockProduct = { id: number; name: string; stock: number }

export type Dashboard = {
  revenue: number // sum of every order total: what shoppers paid
  orderCount: number
  productCount: number // products visible in the store
  lowStock: LowStockProduct[] // visible products with LOW_STOCK_AT units or fewer
  topProducts: TopProduct[]
}

// Every number is computed here, on the server, for both the page and the API.
export async function getDashboard(): Promise<Dashboard> {
  const [orders, productCount, lowStock, soldLines] = await Promise.all([
    db.order.aggregate({ _sum: { total: true }, _count: true }),
    db.product.count({ where: { isActive: true } }),
    db.product.findMany({
      where: { isActive: true, stock: { lte: LOW_STOCK_AT } },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
      select: { id: true, name: true, stock: true },
    }),
    db.orderItem.findMany({ select: { productId: true, quantity: true, priceAtPurchase: true } }),
  ])

  const top = topSellers(soldLines)
  // A product hidden since still counts, because the sales happened.
  const products = await db.product.findMany({
    where: { id: { in: top.map((row) => row.productId) } },
    select: { id: true, name: true, isActive: true },
  })
  const byId = new Map(products.map((product) => [product.id, product]))

  return {
    revenue: orders._sum.total ?? 0,
    orderCount: orders._count,
    productCount,
    lowStock,
    topProducts: top.map((row) => ({ ...row, name: byId.get(row.productId)!.name, isActive: byId.get(row.productId)!.isActive })),
  }
}
