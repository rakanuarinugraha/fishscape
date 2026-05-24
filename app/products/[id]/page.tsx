import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { ArrowLeft, BadgeInfo, Package2 } from "lucide-react"

import AddToCartButton from "@/components/cart/AddToCartButton"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { formatCurrency } from "@/lib/utils"
import type { Product } from "@/types"

interface ProductDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: product } = await supabase
    .from("products")
    .select("id, name, description, price, stock, image_url, category_id, is_active, created_at")
    .eq("id", id)
    .eq("is_active", true)
    .single()

  if (!product) {
    notFound()
  }

  const { data: category } = product.category_id
    ? await supabase
        .from("categories")
        .select("id, name, slug")
        .eq("id", product.category_id)
        .single()
    : { data: null }

  const hydratedProduct: Product = {
    ...product,
    description: product.description,
    image_url: product.image_url,
    category_id: product.category_id,
    is_active: product.is_active,
    created_at: product.created_at,
    categories: category ?? undefined,
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
      <Button asChild variant="ghost" className="mb-4 w-fit text-ocean-700">
        <Link href="/">
          <ArrowLeft className="size-4" />
          Kembali ke katalog
        </Link>
      </Button>

      <section className="grid gap-8 rounded-3xl border border-ocean-100 bg-white p-6 shadow-sm lg:grid-cols-[1.1fr_0.9fr] lg:p-8">
        <div className="flex min-h-[360px] items-center justify-center rounded-3xl bg-gradient-to-br from-aqua-50 via-white to-ocean-50 p-8">
          {hydratedProduct.image_url ? (
            <div className="relative h-full min-h-[320px] w-full overflow-hidden rounded-3xl">
              <Image
                src={hydratedProduct.image_url}
                alt={hydratedProduct.name}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          ) : (
            <span className="text-center text-lg font-medium text-slate-400">
              FishScape
            </span>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-ocean-50 px-3 py-1 text-sm font-medium text-ocean-700">
              {category?.name ?? "Tanpa kategori"}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
              Stok: {hydratedProduct.stock}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold text-slate-900">
            {hydratedProduct.name}
          </h1>

          <p className="mt-4 text-4xl font-bold text-ocean-700">
            {formatCurrency(Number(hydratedProduct.price))}
          </p>

          <p className="mt-5 text-sm leading-7 text-slate-600">
            {hydratedProduct.description ||
              "Produk pilihan FishScape untuk kebutuhan akuarium dan koleksi ikan favoritmu."}
          </p>

          <div className="mt-8 grid gap-3 rounded-2xl bg-ocean-50 p-4 text-sm text-slate-600 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl bg-white p-4">
              <Package2 className="mt-0.5 size-4 text-ocean-600" />
              <div>
                <p className="font-medium text-slate-900">Stok terkini</p>
                <p>Tersedia {hydratedProduct.stock} unit dan siap masuk keranjang.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-white p-4">
              <BadgeInfo className="mt-0.5 size-4 text-ocean-600" />
              <div>
                <p className="font-medium text-slate-900">Siap checkout</p>
                <p></p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <AddToCartButton
              product={hydratedProduct}
              quantity={1}
              className="h-11 bg-ocean-600 px-5 text-white hover:bg-ocean-700"
              fullWidth
            />
            <Button asChild variant="outline" className="h-11 px-5">
              <Link href="/cart">Lihat Keranjang</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
