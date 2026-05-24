import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"

import { NextResponse } from "next/server"

import { getCurrentAuthProfile } from "@/lib/auth"
import { canManageProducts } from "@/lib/roles"

export const runtime = "nodejs"

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
])

const MAX_FILE_SIZE = 4 * 1024 * 1024

function getFileExtension(fileName: string, mimeType: string) {
  const fromName = path.extname(fileName).toLowerCase()

  if (fromName) {
    return fromName
  }

  if (mimeType === "image/png") return ".png"
  if (mimeType === "image/webp") return ".webp"

  return ".jpg"
}

export async function POST(request: Request) {
  const { user, profile } = await getCurrentAuthProfile()

  if (!user || !profile || !canManageProducts(profile.role)) {
    return NextResponse.json(
      { message: "Akses ditolak. Hanya seller atau admin yang bisa upload gambar." },
      { status: 403 }
    )
  }

  const formData = await request.formData()
  const file = formData.get("image")

  if (!(file instanceof File)) {
    return NextResponse.json(
      { message: "File gambar tidak ditemukan." },
      { status: 400 }
    )
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json(
      { message: "Format gambar harus JPG, PNG, atau WEBP." },
      { status: 400 }
    )
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { message: "Ukuran gambar maksimal 4MB." },
      { status: 400 }
    )
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const extension = getFileExtension(file.name, file.type)
  const fileName = `${Date.now()}-${randomUUID()}${extension}`
  const uploadDir = path.join(process.cwd(), "public", "uploads", "products")
  const outputPath = path.join(uploadDir, fileName)

  await mkdir(uploadDir, { recursive: true })
  await writeFile(outputPath, buffer)

  return NextResponse.json({
    imageUrl: `/uploads/products/${fileName}`,
  })
}
