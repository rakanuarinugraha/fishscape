import type { OrderStatus, PaymentStatus } from "@/types"
import { createAdminClient } from "@/lib/supabase/admin"
import { createMidtransSnapClient } from "@/lib/midtrans"
import { sendPaidOrderEmail } from "@/lib/email"

type MidtransStatusResponse = {
  order_id: string
  transaction_id?: string
  transaction_status: string
  fraud_status?: string
  payment_type?: string
  settlement_time?: string
}

function deriveOrderStatusUpdate(statusResponse: MidtransStatusResponse) {
  const transactionStatus = statusResponse.transaction_status
  const fraudStatus = statusResponse.fraud_status

  if (
    transactionStatus === "settlement" ||
    (transactionStatus === "capture" && fraudStatus === "accept")
  ) {
    return {
      orderStatus: "paid" as OrderStatus,
      paymentStatus: transactionStatus as PaymentStatus,
      isPaid: true,
    }
  }

  if (transactionStatus === "cancel" || transactionStatus === "expire") {
    return {
      orderStatus: "cancelled" as OrderStatus,
      paymentStatus: transactionStatus as PaymentStatus,
      isPaid: false,
    }
  }

  if (transactionStatus === "deny") {
    return {
      orderStatus: "pending" as OrderStatus,
      paymentStatus: "deny" as PaymentStatus,
      isPaid: false,
    }
  }

  return {
    orderStatus: "pending" as OrderStatus,
    paymentStatus: "pending" as PaymentStatus,
    isPaid: false,
  }
}

export async function syncMidtransOrderStatus({
  midtransOrderId,
  notificationPayload,
}: {
  midtransOrderId?: string
  notificationPayload?: Record<string, unknown>
}) {
  const snap = createMidtransSnapClient()
  const admin = createAdminClient()

  const statusResponse = notificationPayload
    ? ((await snap.transaction.notification(
        notificationPayload
      )) as MidtransStatusResponse)
    : ((await snap.transaction.status(midtransOrderId!)) as MidtransStatusResponse)

  const lookupOrderId = statusResponse.order_id
  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("*")
    .eq("midtrans_order_id", lookupOrderId)
    .single()

  if (orderError || !order) {
    throw new Error("Pesanan Midtrans tidak ditemukan di database.")
  }

  const { data: orderItems } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", order.id)

  const statusUpdate = deriveOrderStatusUpdate(statusResponse)

  await admin
    .from("orders")
    .update({
      status: statusUpdate.orderStatus,
      payment_status: statusUpdate.paymentStatus,
      payment_method: statusResponse.payment_type ?? order.payment_method,
      midtrans_transaction_id:
        statusResponse.transaction_id ?? order.midtrans_transaction_id,
      paid_at:
        statusUpdate.isPaid && !order.paid_at
          ? statusResponse.settlement_time ?? new Date().toISOString()
          : order.paid_at,
    })
    .eq("id", order.id)

  if (statusUpdate.isPaid && !order.inventory_deducted_at) {
    for (const item of orderItems ?? []) {
      const { data: product } = await admin
        .from("products")
        .select("stock")
        .eq("id", item.product_id)
        .single()

      const nextStock = Math.max(Number(product?.stock ?? 0) - item.quantity, 0)

      await admin
        .from("products")
        .update({ stock: nextStock })
        .eq("id", item.product_id)
    }

    await admin
      .from("orders")
      .update({ inventory_deducted_at: new Date().toISOString() })
      .eq("id", order.id)
  }

  if (statusUpdate.isPaid && !order.confirmation_email_sent_at) {
    try {
      const emailResult = await sendPaidOrderEmail(order, orderItems ?? [])

      if (emailResult.sent) {
        await admin
          .from("orders")
          .update({ confirmation_email_sent_at: new Date().toISOString() })
          .eq("id", order.id)
      }
    } catch (error) {
      console.error("Gagal mengirim email konfirmasi order:", error)
    }
  }

  return statusResponse
}
