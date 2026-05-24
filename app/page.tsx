import Link from "next/link"
import Image from "next/image"

import AddToCartButton from "@/components/cart/AddToCartButton"
import { createClient } from "@/lib/supabase/server"
import { formatCurrency } from "@/lib/utils"
import type { Product } from "@/types"

type SearchParamValue = string | string[] | undefined

interface HomeProps {
  searchParams: Promise<{
    category?: SearchParamValue
    search?: SearchParamValue
    sort?: SearchParamValue
  }>
}

const CATEGORIES = [
  { name: "Semua", slug: "" },
  { name: "Ikan Hias", slug: "ikan-hias" },
  { name: "Ikan Predator", slug: "ikan-predator" },
  { name: "Akuarium", slug: "akuarium-tank" },
  { name: "Filter & Aerasi", slug: "filter-aerasi" },
  { name: "Pakan", slug: "pakan-ikan" },
  { name: "Hiasan", slug: "hiasan-akuarium" },
  { name: "Tanaman Air", slug: "tanaman-air" },
  { name: "Obat & Suplemen", slug: "obat-suplemen" },
]

function getSingleParam(value: SearchParamValue) {
  return Array.isArray(value) ? value[0] : value
}

function buildHomeUrl(params: {
  category?: string
  search?: string
  sort?: string
}) {
  const query = new URLSearchParams()

  if (params.category) query.set("category", params.category)
  if (params.search) query.set("search", params.search)
  if (params.sort) query.set("sort", params.sort)

  const queryString = query.toString()
  return queryString ? `/?${queryString}` : "/"
}

export default async function HomePage({ searchParams }: HomeProps) {
  const params = await searchParams
  const category = getSingleParam(params.category)
  const search = getSingleParam(params.search)
  const sort = getSingleParam(params.sort)

  let products:
    | Array<Pick<Product, "id" | "name" | "price" | "stock" | "image_url" | "category_id">>
    | null = null
  let error: Error | null = null
  let categoryMap = new Map<string, string>()

  try {
    const supabase = await createClient()

    let query = supabase
      .from("products")
      .select("id, name, price, stock, image_url, category_id")
      .eq("is_active", true)

    const { data: categories } = await supabase
      .from("categories")
      .select("id, name, slug")

    categoryMap = new Map((categories ?? []).map((item) => [item.id, item.name]))

    if (category) {
      const { data: selectedCategory } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", category)
        .single()

      if (selectedCategory) {
        query = query.eq("category_id", selectedCategory.id)
      }
    }

    if (search) {
      query = query.ilike("name", `%${search}%`)
    }

    if (sort === "price_asc") {
      query = query.order("price", { ascending: true })
    } else if (sort === "price_desc") {
      query = query.order("price", { ascending: false })
    } else {
      query = query.order("created_at", { ascending: false })
    }

    const result = await query
    products = result.data
    if (result.error) {
      error = new Error(result.error.message)
    }
  } catch (caughtError) {
    error =
      caughtError instanceof Error
        ? caughtError
        : new Error("Supabase connection failed.")
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-ocean-700 via-ocean-600 to-aqua-700 p-8 text-white">
        <div className="relative z-10">
          <p className="mb-1 text-sm font-medium text-ocean-200">
            Toko akuatik terpercaya
          </p>
          <h1 className="mb-2 text-3xl font-bold md:text-4xl">
            Selamat Datang di FishScape
          </h1>
          <p className="mb-5 max-w-lg text-ocean-100">
            Temukan ikan hias, akuarium, pakan, dan aksesori akuatik
            terlengkap dengan harga terbaik.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={buildHomeUrl({ category: "ikan-hias" })}
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-ocean-700 transition-colors hover:bg-ocean-50"
            >
              Lihat Ikan Hias
            </Link>
            <Link
              href={buildHomeUrl({ category: "akuarium-tank" })}
              className="rounded-lg border border-ocean-400 bg-ocean-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ocean-400"
            >
              Akuarium & Tank
            </Link>
          </div>
        </div>
        <div className="absolute right-6 top-1/2 hidden -translate-y-1/2 select-none text-7xl opacity-15 md:block">
          Fish
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <form method="GET" className="flex flex-1 gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          {sort && <input type="hidden" name="sort" value={sort} />}
          <input
            name="search"
            defaultValue={search}
            placeholder="Cari ikan, akuarium, pakan..."
            className="flex-1 rounded-lg border border-ocean-200 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-400"
          />
          <button
            type="submit"
            className="rounded-lg bg-ocean-600 px-4 py-2 text-sm text-white transition-colors hover:bg-ocean-700"
          >
            Cari
          </button>
        </form>

        <form method="GET" className="flex gap-2 sm:w-auto">
          {category && <input type="hidden" name="category" value={category} />}
          {search && <input type="hidden" name="search" value={search} />}
          <select
            name="sort"
            defaultValue={sort}
            className="w-full rounded-lg border border-ocean-200 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-400"
          >
            <option value="">Terbaru</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>
          <button
            type="submit"
            className="rounded-lg border border-ocean-200 bg-white px-4 py-2 text-sm text-ocean-700 transition-colors hover:bg-ocean-50"
          >
            Terapkan
          </button>
        </form>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {CATEGORIES.map((item) => {
          const isActive = (category ?? "") === item.slug

          return (
            <Link
              key={item.slug}
              href={buildHomeUrl({
                category: item.slug || undefined,
                search,
                sort,
              })}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "border-ocean-600 bg-ocean-600 text-white"
                  : "border-ocean-200 bg-white text-ocean-600 hover:bg-ocean-50"
              }`}
            >
              {item.name}
            </Link>
          )
        })}
      </div>

      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-gray-500">
          {products?.length ?? 0} produk ditemukan
          {search && (
            <span>
              {" "}
              untuk &quot;<strong>{search}</strong>&quot;
            </span>
          )}
        </p>
        {(search || category || sort) && (
          <Link
            href="/"
            className="text-sm text-ocean-600 transition-colors hover:underline"
          >
            Reset filter
          </Link>
        )}
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          Produk belum bisa dimuat. Periksa kembali koneksi Supabase dan data
          seed Anda.
        </div>
      ) : products && products.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-transform hover:-translate-y-1"
            >
              <Link
                href={`/products/${product.id}`}
                className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-aqua-50 via-white to-ocean-50 p-6"
              >
                {product.image_url ? (
                  <div className="relative h-full w-full overflow-hidden rounded-xl">
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                    />
                  </div>
                ) : (
                  <span className="text-center text-sm font-medium text-slate-400">
                    FishScape
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex min-h-[72px] items-start justify-between gap-3">
                  <Link
                    href={`/products/${product.id}`}
                    className="line-clamp-2 max-w-[60%] text-base font-semibold text-slate-900 transition-colors hover:text-ocean-700"
                  >
                    {product.name}
                  </Link>
                  <span className="max-w-[40%] rounded-full bg-ocean-50 px-2.5 py-1 text-xs font-medium text-ocean-700">
                    {categoryMap.get(product.category_id ?? "") ?? "Tanpa kategori"}
                  </span>
                </div>

                <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                  <div>
                    <p className="text-lg font-bold text-ocean-700">
                      {formatCurrency(Number(product.price))}
                    </p>
                    <p className="text-xs text-slate-500">
                      Stok tersedia: {product.stock}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/products/${product.id}`}
                      className="inline-flex h-9 items-center justify-center rounded-lg border border-ocean-200 px-3 text-sm font-medium text-ocean-700 transition-colors hover:bg-ocean-50"
                    >
                      Detail
                    </Link>
                    <AddToCartButton
                      product={
                        {
                          ...product,
                          description: null,
                          is_active: true,
                          created_at: "",
                        } satisfies Product
                      }
                      className="h-9 bg-ocean-600 px-3 text-white hover:bg-ocean-700"
                    />
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-ocean-200 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            Produk tidak ditemukan
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
        </div>
      )}
    </div>
  )
}
