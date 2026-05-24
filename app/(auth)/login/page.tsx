"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Fish } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getDefaultRouteForRole } from "@/lib/roles"
import { createClient } from "@/lib/supabase/client"

const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
})

type LoginForm = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginForm) => {
    setLoading(true)

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (error) {
      toast.error("Email atau password salah")
      setLoading(false)
      return
    }

    let destination = "/"
    const userId = authData.user?.id

    if (userId) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle()

      destination = getDefaultRouteForRole(profile?.role)
    }

    toast.success("Login berhasil")
    router.push(destination)
    router.refresh()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ocean-50 px-4">
      <Card className="w-full max-w-md border-ocean-100 shadow-lg">
        <CardHeader className="space-y-2 text-center">
          <div className="flex justify-center">
            <div className="rounded-full bg-ocean-100 p-3">
              <Fish className="h-8 w-8 text-ocean-600" />
            </div>
          </div>
          <CardTitle className="text-2xl text-ocean-800">
            Masuk ke FishScape
          </CardTitle>
          <CardDescription>
            Login customer, seller, atau admin dari satu halaman yang sama
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="kamu@email.com"
                {...register("email")}
                className="border-ocean-200 focus-visible:ring-ocean-400"
              />
              {errors.email ? (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Masukkan password"
                {...register("password")}
                className="border-ocean-200 focus-visible:ring-ocean-400"
              />
              {errors.password ? (
                <p className="text-xs text-red-500">{errors.password.message}</p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-ocean-600 text-white hover:bg-ocean-700"
            >
              {loading ? "Memproses..." : "Masuk"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-gray-500">
            Belum punya akun?{" "}
            <Link
              href="/register"
              className="font-medium text-ocean-600 hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
