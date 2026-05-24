import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import Navbar from "@/components/Navbar"

import Providers from "./providers"
import "./globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "FishScape",
  description: "Mini e-commerce akuatik dengan fish, tank, dan aksesori pilihan.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-ocean-50">
        <Providers>
          <div className="flex min-h-full flex-col">
            <Navbar />
            {children}
          </div>
        </Providers>
      </body>
    </html>
  )
}
