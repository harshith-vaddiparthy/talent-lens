import { BotIcon, LoaderCircleIcon, RotateCcwIcon, UserRoundIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { ChatMessage } from "@/lib/rag/contracts"
import { cn } from "@/lib/utils"

export function ConversationThread({
  messages,
  onSelectCitation,
  onRetry,
}: {
  messages: ChatMessage[]
  onSelectCitation: (id: string) => void
  onRetry?: (messageId: string) => void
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
            {message.status === "streaming" && !message.content ? (
              <p className="flex items-center gap-2 text-muted-foreground">
                <LoaderCircleIcon className="size-3.5 animate-spin" />
                Searching the document…
              </p>
            ) : (
              <p className="whitespace-pre-wrap">{message.content}</p>
            )}
            {message.error && (
              <p className="mt-2 text-xs text-destructive">{message.error}</p>
            )}
            {message.status === "failed" && message.retryable && onRetry && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => onRetry(message.id)}
              >
                <RotateCcwIcon />
                Retry
              </Button>
            )}
            {message.role === "assistant" &&
              message.citationIds &&
              message.citationIds.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {message.citationIds.map((citationId, index) => (
                  <button
                    key={citationId}
                    type="button"
                    onClick={() => onSelectCitation(citationId)}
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
