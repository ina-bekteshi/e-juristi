"use client"

import { useState } from "react"
import { ExternalLink } from "lucide-react"
import { articleLabel } from "@/lib/chat-types"
import { cn } from "@/lib/utils"

export function SourcesPanel({ sources }: { sources: string[] }) {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? sources : sources.slice(0, 4)
  const hasMore = sources.length > 4

  return (
    <aside className="hidden w-80 shrink-0 flex-col border-l border-border/60 bg-card/30 xl:flex">
      <div className="border-b border-border/60 px-5 py-4">
        <h2 className="font-heading font-semibold">Burimet e përdorura</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 scroll-thin">
        {sources.length === 0 ? (
          <p className="px-1 text-sm leading-relaxed text-muted-foreground">
            Burimet e cituara nga Kushtetuta do të shfaqen këtu pas çdo përgjigjeje.
          </p>
        ) : (
          <ul className="space-y-2">
            {visible.map((ref) => (
              <li
                key={ref}
                className="group flex items-start justify-between gap-3 rounded-xl border border-border bg-card/50 p-3 transition-colors hover:border-primary/40"
              >
                <div>
                  <p className="font-medium">{ref}</p>
                  <p className="text-xs text-muted-foreground">{articleLabel(ref)}</p>
                </div>
                <ExternalLink
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                  aria-hidden="true"
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {hasMore && (
        <div className="border-t border-border/60 p-4">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={cn(
              "w-full rounded-xl border border-primary/40 px-3 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10",
            )}
          >
            {expanded ? "Shfaq më pak" : `Shfaq të gjitha nenet (${sources.length})`}
          </button>
        </div>
      )}
    </aside>
  )
}
