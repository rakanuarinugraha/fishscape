"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import { toast } from "sonner"

import { syncMyOrderPaymentStatus } from "@/app/orders/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency, formatDateTime, formatOrderStatus } from "@/lib/utils"
import type { Order, OrderItem } from "@/types"

interface OrderDetailClientProps {
  order: Order
  items: OrderItem[]
  isNewlyCreated: boolean
  cameFromMidtrans: boolean
}

export default function OrderDetailClient({
  order,
  items,
  isNewlyCreated,
  cameFromMidtrans,
}: OrderDetailClientProps) {
  const [currentOrder, setCurrentOrder] = useState(order)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`order-${order.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${order.id}`,
        },
        (payload) => {
          setCurrentOrder((prev) => ({ ...prev, ...payload.new } as Order))
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [order.id])

  const handleSyncStatus = () => {
    startTransition(async () => {
      try {
        await syncMyOrderPaymentStatus(order.id)
        toast.success("Status pembayaran berhasil disinkronkan.")
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Gagal cek status pembayaran."
        )
      }
    })
  }

  return (
    <div className="space-y-6">
      {isNewlyCreated ? (
        <div className="rounded-2xl border border-aqua-200 bg-aqua-50 p-4 text-sm text-aqua-800">
          Pesanan berhasil dibuat. Lanjutkan pembayaran Midtrans untuk
          mengonfirmasi pesananmu.
        </div>
      ) : null}

      {cameFromMidtrans ? (
        <div className="rounded-2xl border border-ocean-200 bg-ocean-50 p-4 text-sm text-ocean-800">
          Kamu baru kembali dari halaman pembayaran. Jika status belum berubah,
          tekan tombol cek status pembayaran.
        </div>
      ) : null}

      <section className="rounded-3xl border border-ocean-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-ocean-500">
              {currentOrder.midtrans_order_id}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Detail Pesanan
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Dibuat pada {formatDateTime(currentOrder.created_at)}
            </p>
          </div>

          <Badge className="bg-ocean-100 text-ocean-700" variant="secondary">
            {formatOrderStatus(currentOrder.status)}
          </Badge>
        </div>

        <div className="mt-6 grid gap-3 rounded-2xl bg-ocean-50 p-4 text-sm text-slate-600">
          <p>
            <span className="font-medium text-slate-900">Alamat:</span>{" "}
            {currentOrder.shipping_address}
          </p>
          <p>
            <span className="font-medium text-slate-900">Pembayaran:</span>{" "}
            {currentOrder.payment_method ?? currentOrder.payment_status}
          </p>
          <p>
            <span className="font-medium text-slate-900">Total:</span>{" "}
            {formatCurrency(Number(currentOrder.total_amount))}
          </p>
        </div>

        <div className="mt-6 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-ocean-100 p-4 sm:flex-row"
            >
              <div className="flex h-24 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-aqua-50 via-white to-ocean-50 sm:w-28">
                {item.product_image_url ? (
                  <div className="relative h-full w-full">
                    <Image
                      src={item.product_image_url}
                      alt={item.product_name}
                      fill
                      className="object-cover"
                      sizes="112px"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">FishScape</span>
                )}
              </div>

              <div className="flex flex-1 items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-900">
                    {item.product_name}
                  </p>
                  <p className="text-sm text-slate-500">
                    {item.quantity} x {formatCurrency(Number(item.price_at_purchase))}
                  </p>
                </div>
                <p className="font-semibold text-ocean-700">
                  {formatCurrency(Number(item.price_at_purchase) * item.quantity)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {currentOrder.status === "pending" && currentOrder.payment_url ? (
            <Button asChild className="bg-ocean-600 text-white hover:bg-ocean-700">
              <Link href={currentOrder.payment_url}>Bayar via Midtrans</Link>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={handleSyncStatus}
          >
            {isPending ? "Mengecek..." : "Cek Status Pembayaran"}
          </Button>
        </div>
      </section>
    </div>
  )
}
