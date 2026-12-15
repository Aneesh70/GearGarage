import { AdminNav } from "@/components/admin/admin-nav"
import { requireAdmin } from "@/lib/auth/guards"

// The server decides: a visitor is sent to login, a shopper gets the 403 page. Every admin page
// and API route checks again on its own, because a layout is not re-run on every navigation.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin("/admin")
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 md:grid md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8 lg:px-8">
      <AdminNav />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
