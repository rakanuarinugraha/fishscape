"use client"

import Image from "next/image"
import { startTransition, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"

import {
  createProduct,
  deleteProduct,
  toggleProductStatus,
  updateProduct,
} from "@/app/dashboard/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/utils"

type CategoryOption = {
  id: string
  name: string
  slug: string
}

type ProductItem = {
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

type ProductFormValues = {
  name: string
  description: string
  price: string
  stock: string
  image_url: string
  category_id: string
  is_active: boolean
}

const EMPTY_FORM: ProductFormValues = {
  name: "",
  description: "",
  price: "",
  stock: "",
  image_url: "",
  category_id: "",
  is_active: true,
}

function getInitialValues(product?: ProductItem): ProductFormValues {
  if (!product) {
    return EMPTY_FORM
  }

  return {
    name: product.name,
    description: product.description ?? "",
    price: String(product.price),
    stock: String(product.stock),
    image_url: product.image_url ?? "",
    category_id: product.category_id ?? "",
    is_active: product.is_active,
  }
}

interface ProductDashboardProps {
  products: ProductItem[]
  categories: CategoryOption[]
}

export default function ProductDashboard({
  products,
  categories,
}: ProductDashboardProps) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null)
  const [formValues, setFormValues] = useState<ProductFormValues>(EMPTY_FORM)
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return products.filter((product) => {
      const matchesQuery =
        !normalizedQuery ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        (product.description ?? "").toLowerCase().includes(normalizedQuery)

      const matchesCategory =
        categoryFilter === "all" || product.category_id === categoryFilter

      return matchesQuery && matchesCategory
    })
  }, [categoryFilter, products, query])

  const openCreateDialog = () => {
    setSelectedProduct(null)
    setFormValues(EMPTY_FORM)
    setSelectedImageFile(null)
    setSelectedImagePreview(null)
    setIsDialogOpen(true)
  }

  const openEditDialog = (product: ProductItem) => {
    setSelectedProduct(product)
    setFormValues(getInitialValues(product))
    setSelectedImageFile(null)
    setSelectedImagePreview(product.image_url)
    setIsDialogOpen(true)
  }

  const handleFieldChange = (
    field: keyof ProductFormValues,
    value: string | boolean
  ) => {
    setFormValues((current) => ({ ...current, [field]: value }))
  }

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null

    setSelectedImageFile(file)

    if (!file) {
      setSelectedImagePreview(formValues.image_url || null)
      return
    }

    setSelectedImagePreview(URL.createObjectURL(file))
  }

  const handleSubmit = async () => {
    setIsPending(true)

    startTransition(async () => {
      try {
        let nextImageUrl = formValues.image_url

        if (selectedImageFile) {
          const uploadFormData = new FormData()
          uploadFormData.append("image", selectedImageFile)

          const uploadResponse = await fetch("/api/uploads/product-image", {
            method: "POST",
            body: uploadFormData,
          })

          const uploadResult = (await uploadResponse.json()) as {
            imageUrl?: string
            message?: string
          }

          if (!uploadResponse.ok || !uploadResult.imageUrl) {
            throw new Error(
              uploadResult.message || "Gagal mengunggah gambar produk."
            )
          }

          nextImageUrl = uploadResult.imageUrl
        }

        const payload = {
          ...formValues,
          image_url: nextImageUrl,
        }

        if (selectedProduct) {
          await updateProduct(selectedProduct.id, payload)
          toast.success("Produk berhasil diperbarui.")
        } else {
          await createProduct(payload)
          toast.success("Produk baru berhasil ditambahkan.")
        }

        setIsDialogOpen(false)
        setSelectedProduct(null)
        setFormValues(EMPTY_FORM)
        setSelectedImageFile(null)
        setSelectedImagePreview(null)
        router.refresh()
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan produk."
        toast.error(message)
      } finally {
        setIsPending(false)
      }
    })
  }

  const handleDelete = async (product: ProductItem) => {
    const confirmed = window.confirm(
      `Hapus produk "${product.name}" dari dashboard?`
    )

    if (!confirmed) {
      return
    }

    setIsPending(true)

    startTransition(async () => {
      try {
        await deleteProduct(product.id)
        toast.success("Produk berhasil dihapus.")
        router.refresh()
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Gagal menghapus produk."
        toast.error(message)
      } finally {
        setIsPending(false)
      }
    })
  }

  const handleStatusToggle = async (product: ProductItem) => {
    setIsPending(true)

    startTransition(async () => {
      try {
        await toggleProductStatus(product.id, !product.is_active)
        toast.success(
          !product.is_active
            ? "Produk berhasil diaktifkan."
            : "Produk berhasil disembunyikan dari katalog."
        )
        router.refresh()
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Gagal mengubah status produk."
        toast.error(message)
      } finally {
        setIsPending(false)
      }
    })
  }

  return (
    <>
      <Card className="border-ocean-100 bg-white shadow-sm">
        <CardHeader className="gap-4 border-b border-ocean-100">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-xl text-slate-900">
                Manajemen produk
              </CardTitle>
              <CardDescription>
                Atur daftar produk yang akan tampil di katalog FishScape.
              </CardDescription>
            </div>

            <Button
              type="button"
              onClick={openCreateDialog}
              disabled={isPending}
              className="h-10 bg-ocean-600 px-4 text-white hover:bg-ocean-700"
            >
              <Plus className="mr-1 size-4" />
              Tambah produk
            </Button>
          </div>

          <div className="grid gap-3 md:grid-cols-[1.4fr_0.8fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama atau deskripsi produk..."
                className="h-10 border-ocean-200 pl-9 focus-visible:ring-ocean-300"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-10 rounded-lg border border-ocean-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-ocean-400 focus:ring-2 focus:ring-ocean-200"
            >
              <option value="all">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent className="px-0 py-0">
          {filteredProducts.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-ocean-100 text-ocean-700">
                <Search className="size-6" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                Produk tidak ditemukan
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Coba ubah kata kunci pencarian, pilih kategori lain, atau
                tambahkan produk baru.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-ocean-50 text-left text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-medium">Produk</th>
                    <th className="px-6 py-4 font-medium">Kategori</th>
                    <th className="px-6 py-4 font-medium">Harga</th>
                    <th className="px-6 py-4 font-medium">Stok</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="border-t border-slate-100 align-top transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-ocean-100 via-white to-aqua-100 text-[11px] font-semibold text-ocean-700">
                            {product.image_url ? (
                              <div className="relative h-full w-full overflow-hidden rounded-2xl">
                                <Image
                                  src={product.image_url}
                                  alt={product.name}
                                  fill
                                  className="object-cover"
                                  sizes="56px"
                                />
                              </div>
                            ) : (
                              "Fish"
                            )}
                          </div>
                          <div className="space-y-1">
                            <p className="font-semibold text-slate-900">
                              {product.name}
                            </p>
                            <p className="max-w-md text-xs leading-5 text-slate-500">
                              {product.description || "Belum ada deskripsi produk."}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {product.categories?.name || "Tanpa kategori"}
                      </td>
                      <td className="px-6 py-4 font-semibold text-ocean-700">
                        {formatCurrency(Number(product.price))}
                      </td>
                      <td className="px-6 py-4 text-slate-700">{product.stock}</td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={product.is_active ? "secondary" : "outline"}
                          className={
                            product.is_active
                              ? "bg-aqua-100 text-aqua-700"
                              : "border-slate-200 text-slate-500"
                          }
                        >
                          {product.is_active ? "Aktif" : "Draft"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleStatusToggle(product)}
                            className="border-ocean-200 text-ocean-700 hover:bg-ocean-50"
                          >
                            {product.is_active ? (
                              <>
                                <EyeOff className="size-4" />
                                Nonaktifkan
                              </>
                            ) : (
                              <>
                                <Eye className="size-4" />
                                Aktifkan
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => openEditDialog(product)}
                            className="border-slate-200 text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="size-4" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleDelete(product)}
                          >
                            <Trash2 className="size-4" />
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl border border-ocean-100 bg-white p-0 text-slate-700">
          <DialogHeader className="border-b border-ocean-100 px-6 py-5">
            <DialogTitle className="text-xl text-slate-900">
              {selectedProduct ? "Edit produk" : "Tambah produk baru"}
            </DialogTitle>
            <DialogDescription>
              Lengkapi detail produk yang akan ditampilkan di katalog FishScape.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 px-6 py-5">
            <div className="grid gap-2">
              <Label htmlFor="name">Nama produk</Label>
              <Input
                id="name"
                value={formValues.name}
                onChange={(event) => handleFieldChange("name", event.target.value)}
                placeholder="Contoh: Arwana Super Red"
                className="h-10 border-ocean-200 focus-visible:ring-ocean-300"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Deskripsi</Label>
              <textarea
                id="description"
                rows={4}
                value={formValues.description}
                onChange={(event) =>
                  handleFieldChange("description", event.target.value)
                }
                placeholder="Jelaskan ukuran, keunggulan, atau kondisi produk."
                className="w-full rounded-xl border border-ocean-200 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-ocean-400 focus:ring-2 focus:ring-ocean-200"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="price">Harga</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  value={formValues.price}
                  onChange={(event) =>
                    handleFieldChange("price", event.target.value)
                  }
                  placeholder="150000"
                  className="h-10 border-ocean-200 focus-visible:ring-ocean-300"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="stock">Stok</Label>
                <Input
                  id="stock"
                  type="number"
                  min="0"
                  value={formValues.stock}
                  onChange={(event) =>
                    handleFieldChange("stock", event.target.value)
                  }
                  placeholder="12"
                  className="h-10 border-ocean-200 focus-visible:ring-ocean-300"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="category">Kategori</Label>
                <select
                  id="category"
                  value={formValues.category_id}
                  onChange={(event) =>
                    handleFieldChange("category_id", event.target.value)
                  }
                  className="h-10 rounded-lg border border-ocean-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-ocean-400 focus:ring-2 focus:ring-ocean-200"
                >
                  <option value="">Tanpa kategori</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="image_file">Upload gambar produk</Label>
                <Input
                  id="image_file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="h-10 border-ocean-200 pt-2 focus-visible:ring-ocean-300"
                />
                <p className="text-xs text-slate-500">
                  Format JPG, PNG, atau WEBP. Maksimal 4MB.
                </p>
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Preview gambar</Label>
              <div className="flex min-h-44 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-ocean-200 bg-gradient-to-br from-ocean-50 via-white to-aqua-50 p-4">
                {selectedImagePreview ? (
                  <div className="relative h-40 w-full overflow-hidden rounded-xl">
                    <Image
                      src={selectedImagePreview}
                      alt={formValues.name || "Preview produk"}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 480px"
                      unoptimized={selectedImagePreview.startsWith("blob:")}
                    />
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">
                    Belum ada gambar yang dipilih.
                  </p>
                )}
              </div>
            </div>

            <label className="flex items-center justify-between rounded-2xl border border-ocean-100 bg-ocean-50/60 px-4 py-3">
              <div>
                <p className="font-medium text-slate-900">Tampilkan di katalog</p>
                <p className="text-xs text-slate-500">
                  Matikan jika produk masih draft atau belum siap dijual.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleFieldChange("is_active", !formValues.is_active)
                }
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  formValues.is_active ? "bg-aqua-500" : "bg-slate-300"
                }`}
                aria-pressed={formValues.is_active}
              >
                <span
                  className={`inline-block size-5 rounded-full bg-white transition-transform ${
                    formValues.is_active ? "translate-x-6" : "translate-x-1"
                  }`}
                />
                <span className="sr-only">Toggle status produk</span>
              </button>
            </label>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-ocean-100 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={isPending}
              className="h-10 border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <X className="size-4" />
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isPending}
              className="h-10 bg-ocean-600 px-5 text-white hover:bg-ocean-700"
            >
              {isPending
                ? "Menyimpan..."
                : selectedProduct
                  ? "Simpan perubahan"
                  : "Tambah produk"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
