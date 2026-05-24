"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/utils"
import useCartStore from "@/store/cartStore"

interface CheckoutPageClientProps {
  initialAddress: string
  initialPhone: string
}

export default function CheckoutPageClient({
  initialAddress,
  initialPhone,
}: CheckoutPageClientProps) {
  const router = useRouter()
  const items = useCartStore((state) => state.items)
  const hasHydrated = useCartStore((state) => state.hasHydrated)
  const clearCart = useCartStore((state) => state.clearCart)
  const subtotal = useCartStore((state) => state.subtotal())
  const [shippingAddress, setShippingAddress] = useState(initialAddress)
  const [phone, setPhone] = useState(initialPhone)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleCheckout = async () => {
    setIsSubmitting(true)

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          shippingAddress,
          phone,
          items: items.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      })

      const result = (await response.json()) as {
        orderId?: string
        message?: string
      }

      if (!response.ok || !result.orderId) {
        throw new Error(result.message || "Gagal membuat order checkout.")
      }

      clearCart()
      toast.success("Order berhasil dibuat. Lanjutkan pembayaran.")
      router.push(`/orders/${result.orderId}?created=1`)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Checkout gagal diproses."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!hasHydrated) {
    return (
      <div className="h-80 animate-pulse rounded-3xl border border-ocean-100 bg-white" />
    )
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-ocean-200 bg-white px-6 py-14 text-center shadow-sm">
        <h2 className="text-2xl font-semibold text-slate-900">
          Keranjang kosong
        </h2>
        <p className="mt-3 text-sm text-slate-500">
          Tambahkan produk dulu sebelum lanjut checkout.
        </p>
        <Button asChild className="mt-6 bg-ocean-600 text-white hover:bg-ocean-700">
          <Link href="/">Kembali belanja</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
      <section className="rounded-3xl border border-ocean-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">
          Detail pengiriman
        </h2>

        <div className="mt-6 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="phone">Nomor telepon</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="08xxxxxxxxxx"
              className="h-10 border-ocean-200 focus-visible:ring-ocean-300"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="shipping_address">Alamat pengiriman</Label>
            <textarea
              id="shipping_address"
              rows={5}
              value={shippingAddress}
              onChange={(event) => setShippingAddress(event.target.value)}
              placeholder="Masukkan alamat lengkap pengiriman"
              className="w-full rounded-xl border border-ocean-200 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-ocean-400 focus:ring-2 focus:ring-ocean-200"
            />
          </div>
        </div>

        <div className="mt-8 rounded-2xl bg-ocean-50 p-4 text-sm text-slate-600">
          Setelah order dibuat, kamu akan diarahkan ke halaman pesanan untuk
          lanjut bayar via Midtrans sandbox.
        </div>
      </section>

      <aside className="rounded-3xl border border-ocean-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">Ringkasan order</h2>
        <div className="mt-6 space-y-4">
          {items.map((item) => (
            <div
              key={item.product.id}
              className="flex items-start justify-between gap-3 text-sm"
            >
              <div>
                <p className="font-medium text-slate-900">{item.product.name}</p>
                <p className="text-slate-500">
                  {item.quantity} x {formatCurrency(Number(item.product.price))}
                </p>
              </div>
              <span className="font-semibold text-ocean-700">
                {formatCurrency(Number(item.product.price) * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-ocean-100 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Total</span>
            <span className="text-2xl font-bold text-ocean-700">
              {formatCurrency(subtotal)}
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={handleCheckout}
            className="w-full bg-ocean-600 text-white hover:bg-ocean-700"
          >
            {isSubmitting ? "Membuat Order..." : "Buat Order & Lanjut Bayar"}
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/cart">Kembali ke keranjang</Link>
          </Button>
        </div>
      </aside>
    </div>
  )
}
