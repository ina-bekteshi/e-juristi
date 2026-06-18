import { BookMarked, ShieldCheck, ScanSearch } from "lucide-react"

const FEATURES = [
  {
    icon: BookMarked,
    title: "Burime të cituara",
    description: "Çdo përgjigje mbështetet në nenet përkatëse të Kushtetutës.",
  },
  {
    icon: ShieldCheck,
    title: "Përgjigje të verifikueshme",
    description: "Transparencë dhe besueshmëri në çdo përgjigje.",
  },
  {
    icon: ScanSearch,
    title: "Kërkim semantik",
    description: "Gjej informacionin e saktë në sekonda.",
  },
]

export function Features() {
  return (
    <section id="si-funksionon" className="border-t border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-balance font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Analizë ligjore e bazuar në Kushtetutën e Shqipërisë
        </h2>
        <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          E-Juristi përdor kërkim semantik mbi tekstin zyrtar dhe një model gjuhësor për të ndërtuar përgjigje të qarta,
          gjithmonë me referenca.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-border bg-card/50 p-6 transition-colors hover:border-primary/40"
            >
              <div className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                <feature.icon className="size-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-heading text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
