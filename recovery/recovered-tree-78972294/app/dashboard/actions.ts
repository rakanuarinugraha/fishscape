'use server'

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getCurrentAuthProfile } from "@/lib/auth"
import { canManageProducts } from "@/lib/roles"
import { createClient } from "@/lib/supabase/server"

const productSchema = z.object({
  name: z.string().trim().min(3, "Nama produk minimal 3 karakter"),
  description: z.string().trim().optional(),
  price: z
    .string()
    .trim()
    .min(1, "Harga wajib diisi")
    .transform((value) => Number(value))
    .pipe(z.number().finite().min(0, "Harga tidak boleh negatif")),
  stock: z
    .string()
    .trim()
    .min(1, "Stok wajib diisi")
    .transform((value) => Number(value))
    .pipe(z.number().int().min(0, "Stok tidak boleh negatif")),
  image_url: z
    .string()
    .trim()
    .url("URL gambar harus valid")
    .or(z.literal(""))
    .optional(),
  category_id: z.string().trim().optional(),
  is_active: z.boolean(),
})

type ProductPayload = z.infer<typeof productSchema>
type ProductFormInput = {
  name: string
  description?: string
  price: string
  stock: string
  image_url?: string
  category_id?: string
  is_active: boolean
}

async function ensureProductManager() {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile) {
    throw new Error("Silakan login untuk mengakses dashboard seller.")
  }

  if (!canManageProducts(profile.role)) {
    throw new Error(
      "Akses ditolak. Hanya seller atau admin yang bisa mengelola produk."
    )
  }

  return await createClient()
}

function normalizePayload(input: ProductFormInput) {
  const parsed: ProductPayload = productSchema.parse(input)

  return {
    name: parsed.name,
    description: parsed.description?.trim() || null,
    price: parsed.price,
    stock: parsed.stock,
    image_url: parsed.image_url?.trim() || null,
    category_id: parsed.category_id?.trim() || null,
    is_active: parsed.is_active,
  }
}

function revalidateProductPages(productId?: string) {
  revalidatePath("/")
  revalidatePath("/dashboard")

  if (productId) {
    revalidatePath(`/products/${productId}`)
  }
}

export async function createProduct(input: ProductFormInput) {
  const supabase = await ensureProductManager()
  const payload = normalizePayload(input)

  const { error } = await supabase.from("products").insert(payload)

  if (error) {
    throw new Error(error.message || "Gagal menambahkan produk.")
  }

  revalidateProductPages()
}

export async function updateProduct(
  productId: string,
  input: ProductFormInput
) {
  const supabase = await ensureProductManager()
  const payload = normalizePayload(input)

  const { error } = await supabase
    .from("products")
    .update(payload)
    .eq("id", productId)

  if (error) {
    throw new Error(error.message || "Gagal memperbarui produk.")
  }

  revalidateProductPages(productId)
}

export async function deleteProduct(productId: string) {
  const supabase = await ensureProductManager()

  const { error } = await supabase.from("products").delete().eq("id", productId)

  if (error) {
    throw new Error(error.message || "Gagal menghapus produk.")
  }

  revalidateProductPages(productId)
}

export async function toggleProductStatus(productId: string, isActive: boolean) {
  const supabase = await ensureProductManager()

  const { error } = await supabase
    .from("products")
    .update({ is_active: isActive })
    .eq("id", productId)

  if (error) {
    throw new Error(error.message || "Gagal mengubah status produk.")
  }

  revalidateProductPages(productId)
}
