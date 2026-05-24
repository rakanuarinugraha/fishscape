'use server'

import { z } from "zod"

import { getCurrentAuthProfile } from "@/lib/auth"
import { syncMidtransOrderStatus } from "@/lib/orders"
import { createAdminClient } from "@/lib/supabase/admin"

const updateStatusSchema = z.enum([
  "processing",
  "shipped",
  "delivered",
  "cancelled",
])

async function ensureAdmin() {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile || profile.role !== "admin") {
    throw new Error("Akses ditolak. Halaman ini khusus admin.")
  }
}

export async function updateOrderStatus(orderId: string, nextStatus: string) {
  await ensureAdmin()

  const parsedStatus = updateStatusSchema.safeParse(nextStatus)

  if (!parsedStatus.success) {
    throw new Error("Status order tidak valid.")
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from("orders")
    .update({ status: parsedStatus.data })
    .eq("id", orderId)

  if (error) {
    throw new Error(error.message || "Gagal memperbarui status order.")
  }
}

export async function syncAdminOrderPaymentStatus(orderId: string) {
  await ensureAdmin()

  const admin = createAdminClient()
  const { data: order, error } = await admin
    .from("orders")
    .select("midtrans_order_id")
    .eq("id", orderId)
    .single()

  if (error || !order?.midtrans_order_id) {
    throw new Error("Order Midtrans tidak ditemukan.")
  }

  await syncMidtransOrderStatus({ midtransOrderId: order.midtrans_order_id })
}
