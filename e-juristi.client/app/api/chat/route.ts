import { NextResponse } from "next/server"

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const message: string = body?.message ?? ""
    const sessionId: string = body?.session_id ?? "default"

    if (!message.trim()) {
      return NextResponse.json({ reply: "Ju lutem shkruani një pyetje." }, { status: 400 })
    }

    const res = await fetch(`${BACKEND_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, session_id: sessionId }),
    })

    if (!res.ok) {
      return NextResponse.json(
        { reply: "Ndodhi një gabim gjatë lidhjes me serverin. Ju lutem provoni përsëri." },
        { status: 502 },
      )
    }

    const data = await res.json()
    return NextResponse.json({ reply: data.reply ?? "" })
  } catch (error) {
    console.log("[v0] chat proxy error:", error instanceof Error ? error.message : error)
    return NextResponse.json(
      { reply: "Nuk u arrit të lidhej me serverin e E-Juristit. Kontrolloni që backend-i është aktiv." },
      { status: 500 },
    )
  }
}
