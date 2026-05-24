import { NextResponse } from "next/server"

import { syncMidtransOrderStatus } from "@/lib/orders"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Record<string, unknown>
    await syncMidtransOrderStatus({ notificationPayload: payload })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Midtrans webhook error:", error)

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Gagal memproses webhook Midtrans.",
      },
      { status: 500 }
    )
  }
}
