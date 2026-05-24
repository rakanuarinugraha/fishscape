"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency, formatDateTime, formatOrderStatus } from "@/lib/utils"
import type { Order } from "@/types"

interface OrdersPageClientProps {
  userId: string
  initialOrders: Order[]
}

export default function OrdersPageClient({
  userId,
  initialOrders,
}: OrdersPageClientProps) {
  const [orders, setOrders] = useState(initialOrders)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`orders-user-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setOrders((current) => {
            if (payload.eventType === "INSERT") {
              return [payload.new as Order, ...current]
            }

            if (payload.eventType === "UPDATE") {
              return current.map((order) =>
                order.id === payload.new.id
                  ? ({ ...order, ...payload.new } as Order)
                  : order
              )
            }

            return current
          })
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userId])

  if (orders.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-ocean-200 bg-white px-6 py-14 text-center shadow-sm">
        <h2 className="text-2xl font-semibold text-slate-900">
          Belum ada pesanan
        </h2>
        <p className="mt-3 text-sm text-slate-500">
          Pesanan pertama kamu akan muncul di sini setelah checkout.
        </p>
        <Button asChild className="mt-6 bg-ocean-600 text-white hover:bg-ocean-700">
          <Link href="/">Belanja sekarang</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <article
          key={order.id}
          className="rounded-3xl border border-ocean-100 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-ocean-500">
                {order.midtrans_order_id}
              </p>
              <h2 className="text-xl font-semibold text-slate-900">
                {formatCurrency(Number(order.total_amount))}
              </h2>
              <p className="text-sm text-slate-500">
                Dibuat pada {formatDateTime(order.created_at)}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <Badge className="bg-ocean-100 text-ocean-700" variant="secondary">
                {formatOrderStatus(order.status)}
              </Badge>
              <Button asChild variant="outline">
                <Link href={`/orders/${order.id}`}>Lihat detail</Link>
              </Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}
