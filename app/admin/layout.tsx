import { AdminNav } from "@/components/admin/admin-nav"
import { getSessionUser } from "@/lib/auth/session"

// The access check lives in each admin page and API route (requireAdmin / requireAdminApi), and
// lib/access.test.ts fails if one is missing. The layout cannot know which page was asked for, so
// it must not redirect: a visitor would always be sent back to /admin instead of the page they
// wanted. It only draws the sidebar for an admin; for anyone else it draws nothing extra, and the
// page's own guard sends a visitor to login (with the right ?next=) or shows the 403 page.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await getSessionUser()
  if (user?.role !== "admin") return children

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 md:grid md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8 lg:px-8">
      <AdminNav />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
