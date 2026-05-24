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
import { createClient } from "@/lib/supabase/client"

const registerSchema = z
  .object({
    full_name: z.string().min(2, "Nama minimal 2 karakter"),
    email: z.string().email("Email tidak valid"),
    password: z.string().min(6, "Password minimal 6 karakter"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Password tidak cocok",
    path: ["confirm_password"],
  })

type RegisterForm = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true)

    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { full_name: data.full_name },
      },
    })

    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }

    toast.success("Akun customer berhasil dibuat! Silakan login.")
    router.push("/login")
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
            Daftar ke FishScape
          </CardTitle>
          <CardDescription>
            Semua pendaftaran publik otomatis dibuat sebagai customer
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="full_name">Nama Lengkap</Label>
              <Input
                id="full_name"
                placeholder="John Doe"
                {...register("full_name")}
                className="border-ocean-200 focus-visible:ring-ocean-400"
              />
              {errors.full_name ? (
                <p className="text-xs text-red-500">
                  {errors.full_name.message}
                </p>
              ) : null}
            </div>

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

            <div className="space-y-1">
              <Label htmlFor="confirm_password">Konfirmasi Password</Label>
              <Input
                id="confirm_password"
                type="password"
                placeholder="Ulangi password"
                {...register("confirm_password")}
                className="border-ocean-200 focus-visible:ring-ocean-400"
              />
              {errors.confirm_password ? (
                <p className="text-xs text-red-500">
                  {errors.confirm_password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-ocean-600 text-white hover:bg-ocean-700"
            >
              {loading ? "Memproses..." : "Buat Akun"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-gray-500">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-medium text-ocean-600 hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
