import { randomUUID } from "node:crypto"

import { NextResponse } from "next/server"
import { z } from "zod"

import { getCurrentAuthProfile } from "@/lib/auth"
import { createMidtransSnapClient } from "@/lib/midtrans"
import { createAdminClient } from "@/lib/supabase/admin"

const checkoutSchema = z.object({
  shippingAddress: z.string().trim().min(10, "Alamat pengiriman minimal 10 karakter"),
  phone: z.string().trim().min(8, "Nomor telepon minimal 8 karakter"),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1),
      })
    )
    .min(1, "Keranjang belanja kosong"),
})

function getAppUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }

  return "http://localhost:3000"
}

export async function POST(request: Request) {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile) {
    return NextResponse.json(
      { message: "Silakan login terlebih dahulu." },
      { status: 401 }
    )
  }

  const rawBody = await request.json()
  const parsedBody = checkoutSchema.safeParse(rawBody)

  if (!parsedBody.success) {
    return NextResponse.json(
      { message: parsedBody.error.issues[0]?.message ?? "Data checkout tidak valid." },
      { status: 400 }
    )
  }

  const { shippingAddress, phone, items } = parsedBody.data
  const admin = createAdminClient()
  const snap = createMidtransSnapClient()

  const productIds = items.map((item) => item.productId)
  const { data: products, error: productsError } = await admin
    .from("products")
    .select("id, name, price, stock, image_url, is_active")
    .in("id", productIds)

  if (productsError || !products) {
    return NextResponse.json(
      { message: "Produk checkout tidak bisa dimuat." },
      { status: 400 }
    )
  }

  const productMap = new Map(products.map((product) => [product.id, product]))
  let totalAmount = 0

  for (const item of items) {
    const product = productMap.get(item.productId)

    if (!product || !product.is_active) {
      return NextResponse.json(
        { message: "Ada produk yang sudah tidak aktif." },
        { status: 400 }
      )
    }

    if (item.quantity > Number(product.stock)) {
      return NextResponse.json(
        { message: `Stok ${product.name} tidak mencukupi.` },
        { status: 400 }
      )
    }

    totalAmount += Number(product.price) * item.quantity
  }

  const midtransOrderId = `FISH-${Date.now()}-${randomUUID().slice(0, 8)}`

  const { data: createdOrder, error: orderError } = await admin
    .from("orders")
    .insert({
      user_id: user.id,
      status: "pending",
      payment_status: "pending",
      total_amount: totalAmount,
      shipping_address: shippingAddress,
      customer_name: profile.full_name,
      customer_email: user.email ?? null,
      customer_phone: phone,
      midtrans_order_id: midtransOrderId,
      payment_method: null,
      payment_token: null,
      payment_url: null,
    })
    .select("*")
    .single()

  if (orderError || !createdOrder) {
    return NextResponse.json(
      { message: orderError?.message ?? "Gagal membuat order." },
      { status: 500 }
    )
  }

  const orderItemsPayload = items.map((item) => {
    const product = productMap.get(item.productId)!

    return {
      order_id: createdOrder.id,
      product_id: product.id,
      product_name: product.name,
      product_image_url: product.image_url,
      quantity: item.quantity,
      price_at_purchase: product.price,
    }
  })

  const { error: orderItemsError } = await admin
    .from("order_items")
    .insert(orderItemsPayload)

  if (orderItemsError) {
    await admin.from("orders").delete().eq("id", createdOrder.id)

    return NextResponse.json(
      { message: orderItemsError.message ?? "Gagal menyimpan item order." },
      { status: 500 }
    )
  }

  try {
    const midtransTransaction = await snap.createTransaction({
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: totalAmount,
      },
      item_details: orderItemsPayload.map((item) => ({
        id: item.product_id,
        price: Number(item.price_at_purchase),
        quantity: item.quantity,
        name: item.product_name,
      })),
      customer_details: {
        first_name: profile.full_name ?? "Customer",
        email: user.email ?? undefined,
        phone,
      },
      callbacks: {
        finish: `${getAppUrl()}/orders/${createdOrder.id}?from=midtrans`,
      },
    })

    await admin
      .from("orders")
      .update({
        payment_token: midtransTransaction.token ?? null,
        payment_url: midtransTransaction.redirect_url ?? null,
      })
      .eq("id", createdOrder.id)

    await admin
      .from("profiles")
      .update({
        phone,
        address: shippingAddress,
      })
      .eq("id", user.id)

    return NextResponse.json({
      orderId: createdOrder.id,
      paymentUrl: midtransTransaction.redirect_url,
    })
  } catch (error) {
    await admin.from("order_items").delete().eq("order_id", createdOrder.id)
    await admin.from("orders").delete().eq("id", createdOrder.id)

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Gagal membuat transaksi Midtrans.",
      },
      { status: 500 }
    )
  }
}
