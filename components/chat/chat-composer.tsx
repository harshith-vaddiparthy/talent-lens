"use client"

import * as React from "react"
import { ArrowUpIcon, PaperclipIcon } from "lucide-react"

import { AttachmentChip } from "@/components/chat/attachment-chip"
import { Button } from "@/components/ui/button"
import type {
  ChatAttachment,
  ProviderHealthResponse,
  RagProvider,
} from "@/lib/rag/contracts"

const MAX_PDF_BYTES = 20 * 1024 * 1024

export function ChatComposer({
  prompt,
  provider,
  providerHealth,
  attachment,
  isStreaming,
  canRemoveAttachment = true,
  onPromptChange,
  onProviderChange,
  onFileSelected,
  onRemoveAttachment,
  onSubmit,
}: {
  prompt: string
  provider: RagProvider
  providerHealth?: ProviderHealthResponse | null
  attachment: ChatAttachment | null
  isStreaming: boolean
  canRemoveAttachment?: boolean
  onPromptChange: (prompt: string) => void
  onProviderChange: (provider: RagProvider) => void
  onFileSelected: (file: File) => void
  onRemoveAttachment: () => void
  onSubmit: () => void
}) {
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  )
  const inputId = React.useId()
  const canSubmit =
    prompt.trim().length > 0 &&
    attachment?.status === "ready" &&
    !isStreaming
  const providerLocked = attachment !== null

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) return

    const hasPdfName = file.name.toLocaleLowerCase().endsWith(".pdf")
    if (!hasPdfName || file.type !== "application/pdf") {
      setValidationError("Choose a PDF file to continue.")
      return
    }

    if (file.size > MAX_PDF_BYTES) {
      setValidationError("Choose a PDF that is 20 MB or smaller.")
      return
    }

    setValidationError(null)
    onFileSelected(file)
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (canSubmit) onSubmit()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-card/90 p-2 shadow-2xl shadow-black/20 backdrop-blur"
    >
      {attachment && (
        <div className="p-2 pb-0">
          <AttachmentChip
            attachment={attachment}
            onRemove={onRemoveAttachment}
            removable={canRemoveAttachment}
          />
        </div>
      )}
      <textarea
        aria-label="Ask a question about your PDF"
        className="min-h-28 w-full resize-none bg-transparent px-4 py-3 text-base leading-7 outline-none placeholder:text-muted-foreground/70"
        placeholder="Ask a question about your PDF…"
        value={prompt}
        onChange={(event) => onPromptChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && canSubmit) {
            event.preventDefault()
            onSubmit()
          }
        }}
      />
      {validationError && (
        <p role="alert" className="px-4 pb-2 text-xs text-destructive">
          {validationError}
        </p>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-border/70 px-2 pt-2">
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-label="Attach PDF"
            onChange={handleFile}
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Choose PDF"
            render={<label htmlFor={inputId} />}
            nativeButton={false}
          >
            <PaperclipIcon />
          </Button>
          <span className="hidden font-mono text-[10px] uppercase tracking-wider text-muted-foreground sm:inline">
            PDF · 20 MB max
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="AI provider"
            value={provider}
            disabled={providerLocked}
            onChange={(event) =>
              onProviderChange(event.target.value as RagProvider)
            }
            className="h-8 rounded-md border border-border bg-muted/35 px-2 font-mono text-[11px] text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option
              value="openai"
              disabled={providerHealth?.providers.openai.available === false}
            >
              OpenAI
              {providerHealth?.providers.openai.available === false
                ? " · unavailable"
                : ""}
            </option>
            <option
              value="ollama"
              disabled={providerHealth?.providers.ollama.available === false}
            >
              Ollama
              {providerHealth?.providers.ollama.available === false
                ? " · unavailable"
                : ""}
            </option>
          </select>
          <Button
            type="submit"
            size="icon"
            disabled={!canSubmit}
            aria-label="Send question"
          >
            <ArrowUpIcon />
          </Button>
        </div>
      </div>
    </form>
  )
}
