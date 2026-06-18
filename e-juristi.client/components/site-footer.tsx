import { ShieldCheck, UserX, BookCheck } from "lucide-react"

const ITEMS = [
  {
    icon: ShieldCheck,
    title: "I sigurt",
    description: "Të dhënat tuaja janë të mbrojtura.",
  },
  {
    icon: UserX,
    title: "Pa regjistrim",
    description: "Përdor pa krijuar llogari.",
  },
  {
    icon: BookCheck,
    title: "I përditësuar",
    description: "Bazuar në Kushtetutën V3 (2024).",
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-card/30">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
        {ITEMS.map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <item.icon className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-medium text-foreground">{item.title}</p>
              <p className="text-sm text-muted-foreground">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-border/60">
        <p className="mx-auto w-full max-w-6xl px-4 py-4 text-center text-xs text-muted-foreground sm:px-6">
          E-Juristi · AI mund të bëjë gabime. Ju lutem, kontrolloni dispozitat para përdorimit zyrtar.
        </p>
      </div>
    </footer>
  )
}
