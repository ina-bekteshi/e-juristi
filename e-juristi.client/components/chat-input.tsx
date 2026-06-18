"use client"

import { type FormEvent, type KeyboardEvent, useRef } from "react"
import { SendHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled: boolean
  suggestions?: string[]
  onSuggestion?: (text: string) => void
}

export function ChatInput({ value, onChange, onSubmit, disabled, suggestions = [], onSuggestion }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!disabled && value.trim()) onSubmit()
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && value.trim()) onSubmit()
    }
  }

  return (
    <div className="border-t border-border/60 px-4 pb-4 pt-3 sm:px-5">
      {suggestions.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              onClick={() => onSuggestion?.(s)}
              className="rounded-full border border-border bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="flex items-end gap-2 rounded-2xl border border-input bg-input/50 px-4 py-2.5 transition-colors focus-within:border-ring">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Bëj pyetjen tënde për Kushtetutën këtu..."
            aria-label="Mesazhi juaj"
            className="max-h-40 flex-1 resize-none bg-transparent py-1.5 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
          />
          <Button
            type="submit"
            size="icon"
            disabled={disabled || !value.trim()}
            aria-label="Dërgo mesazhin"
            className="size-10 shrink-0 rounded-xl"
          >
            <SendHorizontal className="size-5" />
          </Button>
        </div>
      </form>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Përgjigjet mund të përmbajnë pasaktësi. Verifiko gjithmonë me tekstin zyrtar.
      </p>
    </div>
  )
}
