import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { getCurrentAuthProfile } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import OrderDetailClient from "@/components/orders/OrderDetailClient"
import { Button } from "@/components/ui/button"

interface OrderDetailPageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ created?: string; from?: string }>
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: OrderDetailPageProps) {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile) {
    redirect("/login")
  }

  const { id } = await params
  const query = await searchParams
  const admin = createAdminClient()
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", id)
    .single()

  if (!order) {
    notFound()
  }

  if (order.user_id !== user.id && profile.role !== "admin") {
    redirect("/orders")
  }

  const { data: orderItems } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", order.id)

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
      <Button asChild variant="ghost" className="mb-4 w-fit text-ocean-700">
        <Link href="/orders">Kembali ke daftar pesanan</Link>
      </Button>

      <OrderDetailClient
        order={{
          ...order,
          total_amount: Number(order.total_amount),
        }}
        items={(orderItems ?? []).map((item) => ({
          ...item,
          price_at_purchase: Number(item.price_at_purchase),
        }))}
        isNewlyCreated={query.created === "1"}
        cameFromMidtrans={query.from === "midtrans"}
      />
    </main>
  )
}
