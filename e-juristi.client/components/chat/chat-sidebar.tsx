"use client"

import Link from "next/link"
import { Plus, MessagesSquare, Star, BookMarked, Info } from "lucide-react"
import { cn } from "@/lib/utils"
import { Logo } from "@/components/logo"
import type { Conversation } from "@/lib/chat-types"

interface ChatSidebarProps {
  conversations: Conversation[]
  activeId: string
  onSelect: (id: string) => void
  onNew: () => void
}

export function ChatSidebar({ conversations, activeId, onSelect, onNew }: ChatSidebarProps) {
  return (
    <aside className="hidden w-72 shrink-0 flex-col border-r border-border/60 bg-card/30 lg:flex">
      <div className="border-b border-border/60 px-4 py-4">
        <Link href="/" aria-label="E-Juristi — ballina">
          <Logo />
        </Link>
      </div>

      <div className="px-3 py-4">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/25 transition-opacity hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden="true" />
          Pyetje e re
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 scroll-thin">
        <p className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Bisedat e mia</p>
        <ul className="space-y-1">
          {conversations.map((conv) => (
            <li key={conv.id}>
              <button
                type="button"
                onClick={() => onSelect(conv.id)}
                className={cn(
                  "flex w-full items-center gap-2 truncate rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                  conv.id === activeId
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                <MessagesSquare className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{conv.title}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-1 border-t border-border/60 pt-4">
          <SideLink href="/chat" icon={Star} label="Të preferuara" />
          <SideLink href="/burimet" icon={BookMarked} label="Burimet" />
          <SideLink href="/rreth" icon={Info} label="Rreth sistemit" />
        </div>
      </nav>

      <div className="border-t border-border/60 px-4 py-4">
        <div className="rounded-xl border border-border bg-card/50 p-3">
          <p className="text-sm font-medium">Kushtetuta e Shqipërisë</p>
          <p className="text-xs text-muted-foreground">(Kushtetuta V3)</p>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="text-xs text-muted-foreground">Përditësuar: Maj 2024</span>
          </div>
        </div>
      </div>
    </aside>
  )
}

function SideLink({
  href,
  icon: Icon,
  label,
}: {
  href: string
  icon: typeof Star
  label: string
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {label}
    </Link>
  )
}
