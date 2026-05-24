import { redirect } from "next/navigation"

import { getCurrentAuthProfile } from "@/lib/auth"
import CheckoutPageClient from "@/components/checkout/CheckoutPageClient"

export default async function CheckoutPage() {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile) {
    redirect("/login")
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-ocean-500">
          Day 4
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Checkout</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500">
          Lengkapi alamat dan lanjutkan ke pembayaran Midtrans sandbox.
        </p>
      </div>

      <CheckoutPageClient
        initialAddress={profile.address ?? ""}
        initialPhone={profile.phone ?? ""}
      />
    </main>
  )
}
