"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import {
  syncAdminOrderPaymentStatus,
  updateOrderStatus,
} from "@/app/admin/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency, formatDateTime, formatOrderStatus } from "@/lib/utils"
import type { Order, OrderStatus } from "@/types"

interface AdminDashboardClientProps {
  initialOrders: Order[]
  initialLowStockCount: number
}

const MANUAL_STATUSES: OrderStatus[] = [
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

export default function AdminDashboardClient({
  initialOrders,
  initialLowStockCount,
}: AdminDashboardClientProps) {
  const [orders, setOrders] = useState(initialOrders)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("admin-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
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
  }, [])

  const metrics = useMemo(() => {
    const revenue = orders
      .filter((order) =>
        ["paid", "processing", "shipped", "delivered"].includes(order.status)
      )
      .reduce((sum, order) => sum + Number(order.total_amount), 0)

    const pendingOrders = orders.filter((order) => order.status === "pending").length

    return {
      revenue,
      totalOrders: orders.length,
      pendingOrders,
      lowStockCount: initialLowStockCount,
    }
  }, [initialLowStockCount, orders])

  const handleUpdateStatus = (orderId: string, nextStatus: OrderStatus) => {
    setBusyId(orderId)

    startTransition(async () => {
      try {
        await updateOrderStatus(orderId, nextStatus)
        toast.success("Status order berhasil diperbarui.")
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Gagal update status order."
        )
      } finally {
        setBusyId(null)
      }
    })
  }

  const handleSyncPayment = (orderId: string) => {
    setBusyId(orderId)

    startTransition(async () => {
      try {
        await syncAdminOrderPaymentStatus(orderId)
        toast.success("Status Midtrans berhasil disinkronkan.")
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Gagal sinkronkan status Midtrans."
        )
      } finally {
        setBusyId(null)
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-ocean-100 bg-white shadow-sm">
          <CardContent className="py-6">
            <p className="text-sm text-slate-500">Revenue</p>
            <p className="mt-2 text-2xl font-bold text-ocean-700">
              {formatCurrency(metrics.revenue)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-ocean-100 bg-white shadow-sm">
          <CardContent className="py-6">
            <p className="text-sm text-slate-500">Total order</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {metrics.totalOrders}
            </p>
          </CardContent>
        </Card>
        <Card className="border-ocean-100 bg-white shadow-sm">
          <CardContent className="py-6">
            <p className="text-sm text-slate-500">Pending payment</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {metrics.pendingOrders}
            </p>
          </CardContent>
        </Card>
        <Card className="border-ocean-100 bg-white shadow-sm">
          <CardContent className="py-6">
            <p className="text-sm text-slate-500">Low stock</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {metrics.lowStockCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-ocean-100 bg-white shadow-sm">
        <CardContent className="px-0 py-0">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-ocean-50 text-left text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Order</th>
                  <th className="px-6 py-4 font-medium">Customer</th>
                  <th className="px-6 py-4 font-medium">Total</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Dibuat</th>
                  <th className="px-6 py-4 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-t border-slate-100">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">
                        {order.midtrans_order_id}
                      </p>
                      <p className="text-xs text-slate-500">
                        Payment: {order.payment_status}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {order.customer_name || order.customer_email || "Customer"}
                    </td>
                    <td className="px-6 py-4 font-semibold text-ocean-700">
                      {formatCurrency(Number(order.total_amount))}
                    </td>
                    <td className="px-6 py-4">
                      <Badge className="bg-ocean-100 text-ocean-700" variant="secondary">
                        {formatOrderStatus(order.status)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDateTime(order.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === order.id || isPending}
                          onClick={() => handleSyncPayment(order.id)}
                        >
                          Sync Midtrans
                        </Button>
                        {MANUAL_STATUSES.map((status) => (
                          <Button
                            key={status}
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busyId === order.id || isPending}
                            onClick={() => handleUpdateStatus(order.id, status)}
                          >
                            {formatOrderStatus(status)}
                          </Button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
