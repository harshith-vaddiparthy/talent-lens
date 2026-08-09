import { BotIcon, UserRoundIcon } from "lucide-react"

import type { ChatMessage, Citation } from "@/lib/rag/contracts"
import { cn } from "@/lib/utils"

export function ConversationThread({
  messages,
  citations,
  onSelectCitation,
}: {
  messages: ChatMessage[]
  citations: Citation[]
  onSelectCitation: (id: string) => void
}) {
  return (
    <div className="space-y-7">
      {messages.map((message) => (
        <article
          key={message.id}
          className={cn(
            "flex gap-3",
            message.role === "user" && "justify-end"
          )}
        >
          {message.role === "assistant" && (
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
              <BotIcon className="size-4" />
            </span>
          )}
          <div
            className={cn(
              "max-w-2xl text-sm leading-7",
              message.role === "user" &&
                "rounded-2xl rounded-br-md bg-secondary px-4 py-2.5"
            )}
          >
            <p className="whitespace-pre-wrap">{message.content}</p>
            {message.role === "assistant" && citations.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {citations.map((citation, index) => (
                  <button
                    key={citation.id}
                    type="button"
                    onClick={() => onSelectCitation(citation.id)}
                    className="rounded border border-accent/25 bg-accent/5 px-1.5 py-0.5 font-mono text-[10px] text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    [{index + 1}]
                  </button>
                ))}
              </div>
            )}
          </div>
          {message.role === "user" && (
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
              <UserRoundIcon className="size-4" />
            </span>
          )}
        </article>
      ))}
    </div>
  )
}
