import { Scale, FileText } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ChatMessage } from "@/lib/chat-types"

export function MessageBubble({
  message,
  onSelectSource,
}: {
  message: ChatMessage
  onSelectSource?: (ref: string) => void
}) {
  const isAssistant = message.role === "assistant"
  const sources = message.sources ?? []
  const visible = sources.slice(0, 4)
  const extra = sources.length - visible.length

  return (
    <div className={cn("flex w-full gap-3", isAssistant ? "justify-start" : "justify-end")}>
      {isAssistant && (
        <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Scale className="size-4" aria-hidden="true" />
        </div>
      )}

      <div className={cn("flex max-w-[78%] flex-col gap-3", isAssistant ? "items-start" : "items-end")}>
        <div
          className={cn(
            "whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed",
            isAssistant
              ? "rounded-tl-sm bg-card text-card-foreground"
              : "rounded-tr-sm bg-primary text-primary-foreground",
          )}
        >
          {message.content}
        </div>

        {isAssistant && sources.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">Burime:</span>
            <div className="flex flex-wrap gap-2">
              {visible.map((ref) => (
                <button
                  key={ref}
                  type="button"
                  onClick={() => onSelectSource?.(ref)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                >
                  <FileText className="size-3.5 text-primary" aria-hidden="true" />
                  {ref}
                </button>
              ))}
              {extra > 0 && (
                <span className="inline-flex items-center rounded-lg border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground">
                  + {extra} të tjera
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function TypingBubble() {
  return (
    <div className="flex w-full justify-start gap-3">
      <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Scale className="size-4" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-card px-4 py-4">
        <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
        <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
        <span className="size-2 animate-bounce rounded-full bg-muted-foreground" />
      </div>
    </div>
  )
}
