"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ChatHeader } from "@/components/chat-header"
import { ChatInput } from "@/components/chat-input"
import { MessageBubble, TypingBubble } from "@/components/message-bubble"
import { ChatSidebar } from "@/components/chat/chat-sidebar"
import { SourcesPanel } from "@/components/chat/sources-panel"
import { createId, extractSources, SUGGESTIONS, WELCOME_TEXT, type ChatMessage, type Conversation } from "@/lib/chat-types"

function newConversation(): Conversation {
  return {
    id: createId(),
    title: "Bisedë e re",
    createdAt: Date.now(),
    messages: [{ id: "welcome", role: "assistant", content: WELCOME_TEXT }],
  }
}

export function ChatWorkspace() {
  const [conversations, setConversations] = useState<Conversation[]>(() => [newConversation()])
  const [activeId, setActiveId] = useState<string>(() => conversations[0].id)
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [clearing, setClearing] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId],
  )

  // Aggregate every cited article across the active conversation for the sources panel.
  const allSources = useMemo(() => {
    const set = new Set<string>()
    for (const m of active.messages) for (const s of m.sources ?? []) set.add(s)
    return Array.from(set).sort((a, b) => Number.parseInt(a.replace(/\D/g, "")) - Number.parseInt(b.replace(/\D/g, "")))
  }, [active])

  const showSuggestions = active.messages.length <= 1

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [active.messages, loading])

  function updateActive(updater: (conv: Conversation) => Conversation) {
    setConversations((prev) => prev.map((c) => (c.id === activeId ? updater(c) : c)))
  }

  async function send(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return

    const userMessage: ChatMessage = { id: createId(), role: "user", content: trimmed }
    updateActive((c) => ({
      ...c,
      title: c.messages.length <= 1 ? trimmed.slice(0, 40) : c.title,
      messages: [...c.messages, userMessage],
    }))
    setInput("")
    setLoading(true)

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, session_id: activeId }),
      })
      const data = await res.json()
      const reply: string = data.reply ?? "Nuk u mor përgjigje."
      updateActive((c) => ({
        ...c,
        messages: [...c.messages, { id: createId(), role: "assistant", content: reply, sources: extractSources(reply) }],
      }))
    } catch {
      updateActive((c) => ({
        ...c,
        messages: [
          ...c.messages,
          {
            id: createId(),
            role: "assistant",
            content: "Ndodhi një gabim gjatë procesimit të kërkesës tuaj. Ju lutem provoni përsëri.",
          },
        ],
      }))
    } finally {
      setLoading(false)
    }
  }

  async function clearChat() {
    setClearing(true)
    try {
      await fetch(`/api/chat/${encodeURIComponent(activeId)}`, { method: "DELETE" })
    } catch {
      // ignore — reset locally regardless
    } finally {
      updateActive((c) => ({ ...c, title: "Bisedë e re", messages: [{ id: "welcome", role: "assistant", content: WELCOME_TEXT }] }))
      setClearing(false)
    }
  }

  function startNew() {
    const conv = newConversation()
    setConversations((prev) => [conv, ...prev])
    setActiveId(conv.id)
    setInput("")
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <ChatSidebar conversations={conversations} activeId={activeId} onSelect={setActiveId} onNew={startNew} />

      <div className="flex min-w-0 flex-1 flex-col">
        <ChatHeader onClear={clearChat} clearing={clearing} />

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 scroll-thin sm:px-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-6">
            {active.messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {loading && <TypingBubble />}
          </div>
        </div>

        <div className="mx-auto w-full max-w-3xl">
          <ChatInput
            value={input}
            onChange={setInput}
            onSubmit={() => send(input)}
            disabled={loading}
            suggestions={showSuggestions ? SUGGESTIONS.slice(0, 3) : []}
            onSuggestion={(t) => send(t)}
          />
        </div>
      </div>

      <SourcesPanel sources={allSources} />
    </div>
  )
}
