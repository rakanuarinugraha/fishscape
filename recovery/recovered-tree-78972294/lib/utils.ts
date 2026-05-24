import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(price: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price)
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function formatOrderStatus(status: string) {
  switch (status) {
    case "pending":
      return "Menunggu Pembayaran"
    case "paid":
      return "Sudah Dibayar"
    case "processing":
      return "Diproses"
    case "shipped":
      return "Dikirim"
    case "delivered":
      return "Selesai"
    case "cancelled":
      return "Dibatalkan"
    default:
      return status
  }
}
