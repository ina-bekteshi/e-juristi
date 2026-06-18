import { NextResponse } from "next/server"

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000"

export async function DELETE(_request: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params

  try {
    const res = await fetch(`${BACKEND_URL}/api/chat/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    })

    if (!res.ok) {
      return NextResponse.json({ status: "error" }, { status: 502 })
    }

    return NextResponse.json({ status: "cleared" })
  } catch (error) {
    console.log("[v0] clear history error:", error instanceof Error ? error.message : error)
    return NextResponse.json({ status: "error" }, { status: 500 })
  }
}
