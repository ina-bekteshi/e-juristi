"use client"

import { Scale, Star, Share2, Trash2 } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"

interface ChatHeaderProps {
  onClear: () => void
  clearing: boolean
}

export function ChatHeader({ onClear, clearing }: ChatHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3 sm:px-5">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
          <Scale className="size-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-heading text-base font-semibold leading-tight text-foreground">E-Juristi</h1>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
            Duke analizuar Kushtetutën në kohë reale
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <ThemeToggle />
        <Button
          variant="ghost"
          size="sm"
          className="hidden rounded-lg text-muted-foreground hover:text-foreground sm:inline-flex"
        >
          <Star className="size-4" />
          Të preferuara
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="hidden rounded-lg text-muted-foreground hover:text-foreground sm:inline-flex"
        >
          <Share2 className="size-4" />
          Ndaj
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClear}
          disabled={clearing}
          aria-label="Pastro bisedën"
          className="rounded-lg text-muted-foreground hover:text-foreground"
        >
          <Trash2 className="size-5" />
        </Button>
      </div>
    </header>
  )
}
