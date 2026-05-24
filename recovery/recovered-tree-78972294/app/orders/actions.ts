'use server'

import { getCurrentAuthProfile } from "@/lib/auth"
import { syncMidtransOrderStatus } from "@/lib/orders"
import { createAdminClient } from "@/lib/supabase/admin"

export async function syncMyOrderPaymentStatus(orderId: string) {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile) {
    throw new Error("Silakan login terlebih dahulu.")
  }

  const admin = createAdminClient()
  const { data: order, error } = await admin
    .from("orders")
    .select("id, user_id, midtrans_order_id")
    .eq("id", orderId)
    .single()

  if (error || !order) {
    throw new Error("Order tidak ditemukan.")
  }

  if (order.user_id !== user.id && profile.role !== "admin") {
    throw new Error("Anda tidak berhak mengakses order ini.")
  }

  if (!order.midtrans_order_id) {
    throw new Error("Order ini belum punya referensi pembayaran Midtrans.")
  }

  await syncMidtransOrderStatus({ midtransOrderId: order.midtrans_order_id })
}
