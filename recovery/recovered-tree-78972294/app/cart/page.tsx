import CartPageClient from "@/components/cart/CartPageClient"

export default function CartPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-ocean-500">
          Day 3
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Keranjang Belanja
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500">
          Kelola jumlah produk yang ingin dibeli sebelum kita lanjut ke alur
          checkout dan pembayaran.
        </p>
      </div>

      <CartPageClient />
    </main>
  )
}
