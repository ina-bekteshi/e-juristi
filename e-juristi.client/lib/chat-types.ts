export type Role = "user" | "assistant"

export interface ChatMessage {
  id: string
  role: Role
  content: string
  /** Article references parsed out of an assistant reply, e.g. ["Neni 18", "Neni 24"] */
  sources?: string[]
}

export interface Conversation {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
}

const ARTICLE_REGEX = /\bnen(?:i|in|it|e)?\s+(\d{1,3})/gi

/** Extracts unique "Neni X" references from a reply string, in order of appearance. */
export function extractSources(text: string): string[] {
  const seen = new Set<number>()
  const result: string[] = []
  let match: RegExpExecArray | null
  ARTICLE_REGEX.lastIndex = 0
  while ((match = ARTICLE_REGEX.exec(text)) !== null) {
    const num = Number.parseInt(match[1], 10)
    if (!Number.isNaN(num) && !seen.has(num)) {
      seen.add(num)
      result.push(`Neni ${num}`)
    }
  }
  return result
}

/** Short human description for known constitution articles (best-effort labels for the sources panel). */
export const ARTICLE_LABELS: Record<number, string> = {
  15: "Të drejtat e lirive themelore",
  16: "Subjektet e të drejtave",
  17: "Kufizimi i të drejtave",
  18: "E drejta e barazisë para ligjit",
  21: "E drejta për jetën",
  22: "E drejta e lirisë së shprehjes",
  24: "E drejta e lirisë personale",
  27: "Liria dhe siguria",
  41: "E drejta e pronës",
  48: "E drejta për punë",
  49: "E drejta për t'u zgjedhur",
  65: "Kuvendi i Shqipërisë",
  78: "Përbërja e Kuvendit",
  87: "Kompetencat e Presidentit",
  92: "Detyrat e Presidentit",
  124: "Gjykata Kushtetuese",
  125: "Përbërja e Gjykatës Kushtetuese",
}

export function articleLabel(ref: string): string {
  const num = Number.parseInt(ref.replace(/\D/g, ""), 10)
  return ARTICLE_LABELS[num] ?? "Dispozitë e Kushtetutës"
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export const WELCOME_TEXT =
  "Përshëndetje! Unë jam E-Juristi. Jam një model i inteligjencës artificiale, i trajnuar mbi Kushtetutën e Republikës së Shqipërisë (Kushtetuta V3).\n\nSi mund t'ju ndihmoj sot?"

export const SUGGESTIONS = [
  "Cilat janë të drejtat themelore?",
  "Kompetencat e Kuvendit?",
  "Çfarë është Gjykata Kushtetuese?",
  "Cilat janë kompetencat e Presidentit të Republikës?",
]
