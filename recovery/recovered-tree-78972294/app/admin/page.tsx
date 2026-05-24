import Link from "next/link"
import { redirect } from "next/navigation"

import { getCurrentAuthProfile } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import AdminDashboardClient from "@/components/admin/AdminDashboardClient"
import { Button } from "@/components/ui/button"

export default async function AdminPage() {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile) {
    redirect("/login")
  }

  if (profile.role !== "admin") {
    redirect("/")
  }

  const admin = createAdminClient()
  const [{ data: orders }, { data: products }] = await Promise.all([
    admin.from("orders").select("*").order("created_at", { ascending: false }),
    admin.from("products").select("id, stock"),
  ])

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-ocean-500">
            Day 5
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Admin Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Pantau order, revenue, low stock, dan update status pesanan secara
            real-time.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard">Kelola Produk</Link>
        </Button>
      </div>

      <AdminDashboardClient
        initialOrders={(orders ?? []).map((order) => ({
          ...order,
          total_amount: Number(order.total_amount),
        }))}
        initialLowStockCount={(products ?? []).filter((product) => Number(product.stock) <= 5).length}
      />
    </main>
  )
}
