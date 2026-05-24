import Link from "next/link"
import { Package, ShieldCheck, Warehouse } from "lucide-react"
import { redirect } from "next/navigation"

import ProductDashboard from "@/components/dashboard/ProductDashboard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getCurrentAuthProfile } from "@/lib/auth"
import { canManageProducts } from "@/lib/roles"
import { createClient } from "@/lib/supabase/server"

type DashboardCategory = {
  id: string
  name: string
  slug: string
}

type DashboardProduct = {
  id: string
  name: string
  description: string | null
  price: number
  stock: number
  image_url: string | null
  category_id: string | null
  is_active: boolean
  created_at: string
  categories: { name: string | null } | null
}

type DashboardProductQueryResult = Omit<DashboardProduct, "categories"> & {
  categories: { name: string | null }[] | null
}

export default async function DashboardPage() {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user) {
    redirect("/login")
  }

  if (!profile || !canManageProducts(profile.role)) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl items-center px-4 py-12 sm:px-6">
        <Card className="w-full border-ocean-100 bg-white shadow-sm">
          <CardHeader className="border-b border-ocean-100">
            <CardTitle className="text-2xl text-ocean-900">
              Dashboard seller belum terbuka
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <p className="text-sm leading-6 text-slate-600">
              Halaman ini hanya bisa diakses oleh akun dengan role `seller`
              atau `admin`. Untuk versi demo project ini, akun seller/admin
              dibuat secara internal lewat Supabase.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex rounded-lg bg-ocean-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ocean-700"
              >
                Kembali ke katalog
              </Link>
              <Link
                href="/login"
                className="inline-flex rounded-lg bg-ocean-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ocean-700"
              >
                Masuk dengan akun seller/admin
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const supabase = await createClient()
  const [{ data: products, error: productsError }, { data: categories }] =
    await Promise.all([
      supabase
        .from("products")
        .select(
          "id, name, description, price, stock, image_url, category_id, is_active, created_at, categories(name)"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("categories")
        .select("id, name, slug")
        .order("name", { ascending: true }),
    ])

  const safeProducts = ((products ?? []) as DashboardProductQueryResult[]).map(
    (product) => ({
      ...product,
      categories: Array.isArray(product.categories)
        ? product.categories[0] ?? null
        : product.categories,
    })
  )
  const safeCategories = (categories ?? []) as DashboardCategory[]

  const totalProducts = safeProducts.length
  const activeProducts = safeProducts.filter((product) => product.is_active).length
  const totalStock = safeProducts.reduce((sum, product) => sum + product.stock, 0)

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),_transparent_28%),linear-gradient(180deg,_#f0f9ff_0%,_#ffffff_100%)]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 grid gap-4 lg:grid-cols-[1.7fr_repeat(3,1fr)]">
          <Card className="border-ocean-100 bg-gradient-to-br from-ocean-700 via-ocean-600 to-aqua-700 text-white shadow-lg">
            <CardContent className="flex h-full flex-col justify-between gap-6 py-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-ocean-100">
                  Dashboard Seller FishScape
                </p>
                <h1 className="text-3xl font-bold tracking-tight">
                  Kelola produk toko dalam satu tempat
                </h1>
                <p className="max-w-2xl text-sm leading-6 text-ocean-50">
                  Tambahkan produk baru, perbarui stok dan harga, lalu atur
                  status tayang katalog tanpa keluar dari dashboard.
                </p>
              </div>
              <p className="text-sm text-ocean-100">
                Login sebagai: <span className="font-semibold">{profile.full_name || user.email}</span>
              </p>
            </CardContent>
          </Card>

          <Card className="border-ocean-100 bg-white shadow-sm">
            <CardContent className="flex items-center gap-4 py-6">
              <div className="rounded-2xl bg-ocean-100 p-3 text-ocean-700">
                <Package className="size-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total produk</p>
                <p className="text-2xl font-bold text-slate-900">{totalProducts}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-ocean-100 bg-white shadow-sm">
            <CardContent className="flex items-center gap-4 py-6">
              <div className="rounded-2xl bg-aqua-100 p-3 text-aqua-700">
                <ShieldCheck className="size-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Produk aktif</p>
                <p className="text-2xl font-bold text-slate-900">{activeProducts}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-ocean-100 bg-white shadow-sm">
            <CardContent className="flex items-center gap-4 py-6">
              <div className="rounded-2xl bg-coral-400/15 p-3 text-coral-600">
                <Warehouse className="size-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total stok</p>
                <p className="text-2xl font-bold text-slate-900">{totalStock}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {productsError ? (
          <Card className="border-red-200 bg-red-50 text-red-700 shadow-sm">
            <CardContent className="py-6 text-sm">
              Data produk belum bisa dimuat dari Supabase. Periksa koneksi atau
              struktur tabel `products` dan `categories`.
            </CardContent>
          </Card>
        ) : (
          <ProductDashboard products={safeProducts} categories={safeCategories} />
        )}
      </div>
    </div>
  )
}
