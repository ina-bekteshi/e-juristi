import Link from "next/link"
import { ArrowRight, BadgeCheck, FileCheck2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"

const STATS = [
  {
    icon: BadgeCheck,
    value: "100%",
    title: "Bazuar në dokumente zyrtare",
  },
  {
    icon: FileCheck2,
    value: "Verifikueshme",
    title: "Burime të cituara për çdo përgjigje",
  },
  {
    icon: Sparkles,
    value: "Saktë",
    title: "Kërkim semantik në Kushtetutë V3",
  },
]

export function Stats() {
  return (
    <section className="border-t border-border/60 bg-card/30">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          {STATS.map((stat) => (
            <div key={stat.title}>
              <div className="flex items-center gap-2 text-primary">
                <stat.icon className="size-5" aria-hidden="true" />
                <span className="font-heading text-2xl font-bold text-foreground">{stat.value}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stat.title}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card/50 p-8 ring-glow sm:flex-row sm:items-center">
          <div>
            <h3 className="font-heading text-2xl font-bold tracking-tight">Gati për pyetjen tuaj të parë?</h3>
            <p className="mt-2 text-muted-foreground">Pa regjistrim. Filloni bisedën me E-Juristin tani.</p>
          </div>
          <Button asChild size="lg" className="rounded-xl">
            <Link href="/chat">
              Fillo Pyetjen
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
