import Link from "next/link"
import { ArrowRight, FileText } from "lucide-react"
import { SiteNav } from "@/components/site-nav"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"
import { ARTICLE_LABELS } from "@/lib/chat-types"

export const metadata = {
  title: "Burimet · E-Juristi",
  description: "Nenet e Kushtetutës së Republikës së Shqipërisë të përdorura nga E-Juristi.",
}

export default function BurimetPage() {
  const articles = Object.entries(ARTICLE_LABELS).map(([num, label]) => ({
    num: Number(num),
    label,
  }))

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border/60">
          <div className="glow-violet pointer-events-none absolute inset-x-0 top-0 h-72" aria-hidden="true" />
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
            <span className="inline-flex items-center rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              Baza e të dhënave
            </span>
            <h1 className="mt-6 text-balance font-heading text-4xl font-bold tracking-tight sm:text-5xl">
              Burimet ligjore
            </h1>
            <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
              E-Juristi mbështetet në Kushtetutën e Republikës së Shqipërisë (Kushtetuta V3, 2024). Çdo përgjigje citon
              nenet përkatëse, të cilat mund t&apos;i verifikoni me tekstin zyrtar.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="font-heading text-xl font-semibold">Nene të cituara shpesh</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <div
                key={a.num}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card/50 p-5 transition-colors hover:border-primary/40"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                  <FileText className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium">Neni {a.num}</p>
                  <p className="text-sm text-muted-foreground">{a.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card/50 p-8 ring-glow sm:flex-row sm:items-center">
            <div>
              <h3 className="font-heading text-2xl font-bold tracking-tight">Keni një pyetje për një nen?</h3>
              <p className="mt-2 text-muted-foreground">Pyesni E-Juristin dhe merrni përgjigje me referenca.</p>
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
