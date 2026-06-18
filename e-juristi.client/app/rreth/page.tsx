import Link from "next/link"
import { ArrowRight, ScanSearch, Database, MessageSquareText, ShieldAlert } from "lucide-react"
import { SiteNav } from "@/components/site-nav"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"

export const metadata = {
  title: "Rreth sistemit · E-Juristi",
  description: "Si funksionon E-Juristi: kërkim semantik dhe gjenerim përgjigjesh mbi Kushtetutën e Shqipërisë.",
}

const STEPS = [
  {
    icon: MessageSquareText,
    title: "1. Bëni pyetjen",
    description: "Shkruani pyetjen tuaj ligjore në gjuhë natyrale shqipe, ashtu siç do t'ia bënit një juristi.",
  },
  {
    icon: ScanSearch,
    title: "2. Kërkim semantik",
    description: "Sistemi kërkon nenet më të përshtatshme në Kushtetutë duke përdorur kërkim semantik (RAG).",
  },
  {
    icon: Database,
    title: "3. Konteksti ligjor",
    description: "Nenet përkatëse i jepen modelit si kontekst i besueshëm për të ndërtuar përgjigjen.",
  },
  {
    icon: MessageSquareText,
    title: "4. Përgjigje me burime",
    description: "Merrni një përgjigje të qartë, gjithmonë me referencat e neneve të cituara.",
  },
]

export default function RrethPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border/60">
          <div className="glow-violet pointer-events-none absolute inset-x-0 top-0 h-72" aria-hidden="true" />
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
            <span className="inline-flex items-center rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              Rreth sistemit
            </span>
            <h1 className="mt-6 text-balance font-heading text-4xl font-bold tracking-tight sm:text-5xl">
              Si funksionon E-Juristi
            </h1>
            <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
              E-Juristi është një asistent ligjor i bazuar në inteligjencën artificiale, i trajnuar mbi Kushtetutën e
              Republikës së Shqipërisë. Ai kombinon kërkimin semantik me një model gjuhësor për përgjigje të
              verifikueshme.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2">
            {STEPS.map((step) => (
              <div key={step.title} className="rounded-2xl border border-border bg-card/50 p-6">
                <div className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <step.icon className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-border bg-secondary/40 p-6">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium">Kufizimet</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                E-Juristi nuk zëvendëson këshillimin ligjor profesional. AI mund të bëjë gabime — verifikoni gjithmonë
                dispozitat me tekstin zyrtar para përdorimit zyrtar.
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card/50 p-8 ring-glow sm:flex-row sm:items-center">
            <div>
              <h3 className="font-heading text-2xl font-bold tracking-tight">Provojeni vetë</h3>
              <p className="mt-2 text-muted-foreground">Bëni pyetjen tuaj të parë për Kushtetutën.</p>
            </div>
            <Button asChild size="lg" className="rounded-xl">
              <Link href="/chat">
                Fillo Pyetjen
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
