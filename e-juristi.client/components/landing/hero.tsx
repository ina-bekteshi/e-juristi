import Image from "next/image"
import Link from "next/link"
import { ArrowRight, CheckCircle2, ScanSearch } from "lucide-react"
import { Button } from "@/components/ui/button"

const POINTS = [
  { icon: CheckCircle2, text: "Përgjigje të bazuara në dokumente zyrtare" },
  { icon: CheckCircle2, text: "Burime të cituara dhe të verifikueshme" },
  { icon: ScanSearch, text: "Kërkim semantik në Kushtetutë (Kushtetuta V3)" },
]

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="glow-violet pointer-events-none absolute inset-x-0 top-0 h-[420px]" aria-hidden="true" />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            Asistent ligjor me AI
          </span>
          <h1 className="mt-6 text-balance font-heading text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            Kuptoni Kushtetutën në <span className="text-primary">sekonda.</span>
          </h1>
          <p className="mt-6 max-w-md text-pretty leading-relaxed text-muted-foreground">
            Bëni pyetje në gjuhë natyrale dhe merrni përgjigje të bazuara në nenet përkatëse të Kushtetutës së Republikës
            së Shqipërisë.
          </p>

          <ul className="mt-8 space-y-3">
            {POINTS.map((point) => (
              <li key={point.text} className="flex items-center gap-3 text-sm">
                <point.icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span>{point.text}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="rounded-xl">
              <Link href="/chat">
                Fillo Pyetjen
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-xl bg-transparent">
              <Link href="#si-funksionon">Si funksionon?</Link>
            </Button>
          </div>
        </div>

        <div className="relative lg:scale-160">
          <div className="relative overflow-hidden rounded-3xl">
            <Image
              src="/image.png"
              alt="Kushtetuta e Republikës së Shqipërisë me peshoren e drejtësisë"
              width={900}
              height={900}
              priority
              className="h-auto w-full rounded-3xl object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
