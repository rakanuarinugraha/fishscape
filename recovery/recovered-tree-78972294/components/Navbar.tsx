"use client"

import Link from "next/link"
import {
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingCart,
  User,
  X,
  Fish,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { User as SupabaseUser } from "@supabase/supabase-js"

import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import type { UserRole } from "@/types"
import useCartStore from "@/store/cartStore"

export default function Navbar() {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [supabase] = useState(createClient)
  const router = useRouter()
  const totalItems = useCartStore((state) => state.totalItems())
  const hasHydrated = useCartStore((state) => state.hasHydrated)

  useEffect(() => {
    async function syncSession() {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)

      if (!data.user) {
        setRole(null)
        return
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle()

      setRole((profile?.role as UserRole | undefined) ?? "customer")
    }

    syncSession()

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setUser(session?.user ?? null)

        if (!session?.user) {
          setRole(null)
          return
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle()

        setRole((profile?.role as UserRole | undefined) ?? "customer")
      }
    )

    return () => listener.subscription.unsubscribe()
  }, [supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setRole(null)
    router.push("/")
    router.refresh()
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-ocean-100 bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold text-ocean-700"
          >
            <Fish className="h-6 w-6 text-ocean-500" />
            FishScape
          </Link>

          <div className="hidden items-center gap-6 text-sm text-gray-600 md:flex">
            <Link href="/" className="transition-colors hover:text-ocean-600">
              Semua Produk
            </Link>
            <Link
              href="/?category=ikan-hias"
              className="transition-colors hover:text-ocean-600"
            >
              Ikan Hias
            </Link>
            <Link
              href="/?category=akuarium-tank"
              className="transition-colors hover:text-ocean-600"
            >
              Akuarium
            </Link>
            <Link
              href="/?category=pakan-ikan"
              className="transition-colors hover:text-ocean-600"
            >
              Pakan
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/cart">
              <Button variant="ghost" size="icon" className="relative">
                <ShoppingCart className="h-5 w-5 text-ocean-600" />
                {hasHydrated && totalItems > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-coral-500 text-xs font-bold text-white">
                    {totalItems}
                  </span>
                ) : null}
              </Button>
            </Link>

            {user ? (
              <div className="flex items-center gap-1">
                {role === "seller" || role === "admin" ? (
                  <Link href="/dashboard">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Dashboard Seller"
                    >
                      <LayoutDashboard className="h-5 w-5 text-ocean-600" />
                    </Button>
                  </Link>
                ) : null}

                {role === "admin" ? (
                  <Link href="/admin">
                    <Button variant="ghost" className="text-sm text-ocean-600">
                      Admin
                    </Button>
                  </Link>
                ) : null}

                <Link href="/orders">
                  <Button variant="ghost" size="icon" title="My Orders">
                    <User className="h-5 w-5 text-ocean-600" />
                  </Button>
                </Link>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  title="Logout"
                  className="hover:bg-red-50 hover:text-red-500"
                >
                  <LogOut className="h-5 w-5" />
                </Button>

                <span className="hidden max-w-[120px] truncate text-xs text-gray-400 md:block">
                  {user.email}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" className="text-sm text-ocean-600">
                    Masuk
                  </Button>
                </Link>
                <Link href="/register">
                  <Button className="bg-ocean-600 text-sm text-white hover:bg-ocean-700">
                    Daftar
                  </Button>
                </Link>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {menuOpen ? (
          <div className="space-y-1 border-t border-ocean-100 py-3 md:hidden">
            {user && (role === "seller" || role === "admin") ? (
              <Link
                href="/dashboard"
                className="block rounded-lg px-3 py-2 text-sm text-ocean-700 hover:bg-ocean-50"
                onClick={() => setMenuOpen(false)}
              >
                Dashboard Seller
              </Link>
            ) : null}
            {user && role === "admin" ? (
              <Link
                href="/admin"
                className="block rounded-lg px-3 py-2 text-sm text-ocean-700 hover:bg-ocean-50"
                onClick={() => setMenuOpen(false)}
              >
                Admin
              </Link>
            ) : null}
            <Link
              href="/"
              className="block rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50"
              onClick={() => setMenuOpen(false)}
            >
              Semua Produk
            </Link>
            <Link
              href="/?category=ikan-hias"
              className="block rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50"
              onClick={() => setMenuOpen(false)}
            >
              Ikan Hias
            </Link>
            <Link
              href="/?category=akuarium-tank"
              className="block rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50"
              onClick={() => setMenuOpen(false)}
            >
              Akuarium
            </Link>
            <Link
              href="/?category=pakan-ikan"
              className="block rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50"
              onClick={() => setMenuOpen(false)}
            >
              Pakan
            </Link>
          </div>
        ) : null}
      </div>
    </nav>
  )
}
