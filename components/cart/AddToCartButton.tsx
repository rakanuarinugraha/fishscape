"use client"

import { ShoppingCart } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import useCartStore from "@/store/cartStore"
import type { Product } from "@/types"

interface AddToCartButtonProps {
  product: Product
  quantity?: number
  className?: string
  fullWidth?: boolean
}

export default function AddToCartButton({
  product,
  quantity = 1,
  className,
  fullWidth = false,
}: AddToCartButtonProps) {
  const addItem = useCartStore((state) => state.addItem)
  const currentQuantity = useCartStore((state) => state.itemQuantity(product.id))

  const isOutOfStock = product.stock <= 0
  const hasReachedStockLimit = currentQuantity >= product.stock

  const handleAddToCart = () => {
    if (isOutOfStock) {
      toast.error("Stok produk sedang habis")
      return
    }

    if (hasReachedStockLimit) {
      toast.error("Jumlah di keranjang sudah mencapai batas stok")
      return
    }

    addItem(product, quantity)
    toast.success(`${product.name} ditambahkan ke keranjang`)
  }

  return (
    <Button
      type="button"
      onClick={handleAddToCart}
      disabled={isOutOfStock || hasReachedStockLimit}
      className={className}
      variant="default"
      size="sm"
    >
      <ShoppingCart className="size-4" />
      <span className={fullWidth ? "w-full text-center" : ""}>
        {isOutOfStock
          ? "Stok Habis"
          : hasReachedStockLimit
            ? "Batas Tercapai"
            : "Tambah"}
      </span>
    </Button>
  )
}
