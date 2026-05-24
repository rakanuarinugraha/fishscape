"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import type { CartItem, Product } from "@/types"

interface CartStore {
  items: CartItem[]
  hasHydrated: boolean
  addItem: (product: Product, quantity?: number) => void
  updateQuantity: (productId: string, quantity: number) => void
  removeItem: (productId: string) => void
  clearCart: () => void
  totalItems: () => number
  subtotal: () => number
  itemQuantity: (productId: string) => number
  setHasHydrated: (value: boolean) => void
}

const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      addItem: (product, quantity = 1) => {
        const existingItem = get().items.find((item) => item.product.id === product.id)

        if (existingItem) {
          const nextQuantity = Math.min(existingItem.quantity + quantity, product.stock)
          set({
            items: get().items.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: nextQuantity }
                : item
            ),
          })
          return
        }

        set({
          items: [
            ...get().items,
            {
              product,
              quantity: Math.min(quantity, product.stock),
            },
          ],
        })
      },
      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          set({
            items: get().items.filter((item) => item.product.id !== productId),
          })
          return
        }

        set({
          items: get().items.map((item) =>
            item.product.id === productId
              ? {
                  ...item,
                  quantity: Math.min(quantity, item.product.stock),
                }
              : item
          ),
        })
      },
      removeItem: (productId) =>
        set({
          items: get().items.filter((item) => item.product.id !== productId),
        }),
      clearCart: () => set({ items: [] }),
      totalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: () =>
        get().items.reduce(
          (sum, item) => sum + Number(item.product.price) * item.quantity,
          0
        ),
      itemQuantity: (productId) =>
        get().items.find((item) => item.product.id === productId)?.quantity ?? 0,
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: "fishscape-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)

export default useCartStore
