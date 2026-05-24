import { redirect } from "next/navigation"

import { getCurrentAuthProfile } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import OrdersPageClient from "@/components/orders/OrdersPageClient"

export default async function OrdersPage() {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile) {
    redirect("/login")
  }

  const admin = createAdminClient()
  const { data: orders } = await admin
    .from("orders")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-ocean-500">
          Day 5
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Pesanan Saya</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500">
          Pantau status pembayaran dan proses pesananmu secara real-time.
        </p>
      </div>

      <OrdersPageClient
        userId={user.id}
        initialOrders={(orders ?? []).map((order) => ({
          ...order,
          total_amount: Number(order.total_amount),
        }))}
      />
    </main>
  )
}
