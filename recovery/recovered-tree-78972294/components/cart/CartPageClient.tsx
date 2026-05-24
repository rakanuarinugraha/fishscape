"use client"

import Link from "next/link"
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import useCartStore from "@/store/cartStore"
import { formatCurrency } from "@/lib/utils"

export default function CartPageClient() {
  const items = useCartStore((state) => state.items)
  const hasHydrated = useCartStore((state) => state.hasHydrated)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const removeItem = useCartStore((state) => state.removeItem)
  const clearCart = useCartStore((state) => state.clearCart)
  const subtotal = useCartStore((state) => state.subtotal())

  if (!hasHydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1.7fr_0.9fr]">
        <div className="space-y-4">
          {[...Array(2)].map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-2xl border border-ocean-100 bg-white"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-ocean-100 bg-white" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-ocean-200 bg-white px-6 py-14 text-center shadow-sm">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-ocean-100 text-ocean-700">
          <ShoppingBag className="size-8" />
        </div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Keranjang kamu masih kosong
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500">
          Yuk tambahkan ikan, akuarium, atau aksesori favoritmu ke keranjang
          sebelum lanjut checkout.
        </p>
        <Button asChild className="mt-6 bg-ocean-600 text-white hover:bg-ocean-700">
          <Link href="/">Lanjut Belanja</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.7fr_0.9fr]">
      <div className="space-y-4">
        {items.map((item) => {
          const itemTotal = Number(item.product.price) * item.quantity

          return (
            <article
              key={item.product.id}
              className="flex flex-col gap-4 rounded-2xl border border-ocean-100 bg-white p-5 shadow-sm sm:flex-row"
            >
              <div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl bg-gradient-to-br from-aqua-50 via-white to-ocean-50 text-sm font-medium text-slate-400 sm:w-40">
                {item.product.image_url ? "Gambar produk" : "FishScape"}
              </div>

              <div className="flex flex-1 flex-col gap-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <Link
                      href={`/products/${item.product.id}`}
                      className="text-lg font-semibold text-slate-900 transition-colors hover:text-ocean-700"
                    >
                      {item.product.name}
                    </Link>
                    <p className="text-sm text-slate-500">
                      Harga satuan: {formatCurrency(Number(item.product.price))}
                    </p>
                    <p className="text-xs text-slate-500">
                      Stok tersedia: {item.product.stock}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm text-slate-500">Total item</p>
                    <p className="text-xl font-bold text-ocean-700">
                      {formatCurrency(itemTotal)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full border border-ocean-100 bg-ocean-50 p-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() =>
                        updateQuantity(item.product.id, item.quantity - 1)
                      }
                    >
                      <Minus className="size-4" />
                    </Button>
                    <span className="min-w-8 text-center text-sm font-semibold text-slate-900">
                      {item.quantity}
                    </span>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={item.quantity >= item.product.stock}
                      onClick={() =>
                        updateQuantity(item.product.id, item.quantity + 1)
                      }
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    className="w-fit text-red-500 hover:bg-red-50 hover:text-red-600"
                    onClick={() => removeItem(item.product.id)}
                  >
                    <Trash2 className="size-4" />
                    Hapus
                  </Button>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <aside className="rounded-2xl border border-ocean-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">Ringkasan Belanja</h2>
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Total item</span>
            <span>{items.length} produk</span>
          </div>
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="border-t border-ocean-100 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">Estimasi total</span>
              <span className="text-2xl font-bold text-ocean-700">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Ongkir dan metode pembayaran akan kita sambungkan di tahap checkout.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <Button className="w-full bg-ocean-600 text-white hover:bg-ocean-700">
            Lanjut ke Checkout
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={clearCart}
          >
            Kosongkan Keranjang
          </Button>
          <Button asChild variant="ghost" className="w-full text-ocean-700">
            <Link href="/">Tambah Produk Lagi</Link>
          </Button>
        </div>
      </aside>
    </div>
  )
}
