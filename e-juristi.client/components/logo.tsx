import { Scale } from "lucide-react"
import { cn } from "@/lib/utils"

export function Logo({
  className,
  size = "md",
  showText = true,
}: {
  className?: string
  size?: "sm" | "md" | "lg"
  showText?: boolean
}) {
  const box = size === "lg" ? "size-12" : size === "sm" ? "size-8" : "size-10"
  const icon = size === "lg" ? "size-6" : size === "sm" ? "size-4" : "size-5"
  const title = size === "lg" ? "text-xl" : "text-base"

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30",
          box,
        )}
      >
        <Scale className={icon} aria-hidden="true" />
      </div>
      {showText && (
        <div className="leading-tight">
          <p className={cn("font-heading font-semibold tracking-tight", title)}>E-Juristi</p>
          <p className="text-xs text-muted-foreground">Asistent ligjor me AI</p>
        </div>
      )}
    </div>
  )
}
