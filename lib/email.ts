import { Resend } from "resend"

import type { Order, OrderItem } from "@/types"
import { formatCurrency } from "@/lib/utils"

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY

  if (!apiKey) {
    return null
  }

  return new Resend(apiKey)
}

export async function sendPaidOrderEmail(order: Order, items: OrderItem[]) {
  const resend = getResendClient()
  const from = process.env.RESEND_FROM_EMAIL

  if (!resend || !from || !order.customer_email) {
    return { sent: false }
  }

  const itemsHtml = items
    .map(
      (item) =>
        `<li>${item.product_name} x${item.quantity} - ${formatCurrency(
          Number(item.price_at_purchase) * item.quantity
        )}</li>`
    )
    .join("")

  const { error } = await resend.emails.send({
    from,
    to: [order.customer_email],
    subject: `Pembayaran diterima untuk pesanan ${order.midtrans_order_id}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Pesanan kamu sudah dibayar</h2>
        <p>Halo ${order.customer_name ?? "Customer"},</p>
        <p>Pembayaran untuk pesanan <strong>${order.midtrans_order_id}</strong> sudah kami terima.</p>
        <p>Total: <strong>${formatCurrency(Number(order.total_amount))}</strong></p>
        <p>Alamat pengiriman: ${order.shipping_address}</p>
        <h3>Ringkasan item</h3>
        <ul>${itemsHtml}</ul>
        <p>Status pesanan saat ini: <strong>paid</strong></p>
        <p>Terima kasih sudah berbelanja di FishScape.</p>
      </div>
    `,
  })

  if (error) {
    throw new Error(error.message)
  }

  return { sent: true }
}
