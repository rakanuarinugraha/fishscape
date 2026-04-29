"use client"

import Link from "next/link"
import { ShoppingCart, Fish, User, LogOut, Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import type { User as SupabaseUser } from "@supabase/supabase-js"
import useCartStore from "@/store/cartStore"

export default function Navbar() {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const router = useRouter()
  const supabase = createClient()
  const totalItems = useCartStore((s) => s.totalItems())

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-ocean-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-ocean-700">
            <Fish className="w-6 h-6 text-ocean-500" />
            FishScape
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-6 text-sm text-gray-600">
            <Link href="/" className="hover:text-ocean-600 transition-colors">Semua Produk</Link>
            <Link href="/?category=ikan-hias" className="hover:text-ocean-600 transition-colors">Ikan Hias</Link>
            <Link href="/?category=akuarium-tank" className="hover:text-ocean-600 transition-colors">Akuarium</Link>
            <Link href="/?category=pakan-ikan" className="hover:text-ocean-600 transition-colors">Pakan</Link>
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2">

            {/* Cart */}
            <Link href="/cart">
              <Button variant="ghost" size="icon" className="relative">
                <ShoppingCart className="w-5 h-5 text-ocean-600" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 bg-coral-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {totalItems}
                  </span>
                )}
              </Button>
            </Link>

            {/* Auth */}
            {user ? (
              <div className="flex items-center gap-1">
                <Link href="/orders">
                  <Button variant="ghost" size="icon" title="My Orders">
                    <User className="w-5 h-5 text-ocean-600" />
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  title="Logout"
                  className="hover:bg-red-50 hover:text-red-500"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
                {/* User email indicator */}
                <span className="hidden md:block text-xs text-gray-400 max-w-[120px] truncate">
                  {user.email}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" className="text-ocean-600 text-sm">
                    Masuk
                  </Button>
                </Link>
                <Link href="/register">
                  <Button className="bg-ocean-600 hover:bg-ocean-700 text-white text-sm">
                    Daftar
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-ocean-100 py-3 space-y-1">
            <Link href="/" className="block px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50 rounded-lg" onClick={() => setMenuOpen(false)}>Semua Produk</Link>
            <Link href="/?category=ikan-hias" className="block px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50 rounded-lg" onClick={() => setMenuOpen(false)}>Ikan Hias</Link>
            <Link href="/?category=akuarium-tank" className="block px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50 rounded-lg" onClick={() => setMenuOpen(false)}>Akuarium</Link>
            <Link href="/?category=pakan-ikan" className="block px-3 py-2 text-sm text-gray-600 hover:bg-ocean-50 rounded-lg" onClick={() => setMenuOpen(false)}>Pakan</Link>
          </div>
        )}
      </div>
    </nav>
  )
}