"use client"

import { FileSearchIcon, QuoteIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { Citation } from "@/lib/rag/contracts"
import { cn } from "@/lib/utils"

export function EvidenceRail({
  citations,
  selectedCitationId,
  onSelectCitation,
}: {
  citations: Citation[]
  selectedCitationId: string | null
  onSelectCitation: (id: string) => void
}) {
  const selected =
    citations.find((citation) => citation.id === selectedCitationId) ??
    citations[0]

  if (!selected) {
    return (
      <aside className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        <FileSearchIcon className="mx-auto mb-3 size-5" />
        Evidence appears here when a source supports the answer.
      </aside>
    )
  }

  return (
    <aside className="overflow-hidden rounded-xl border border-border bg-card/70">
      <div className="border-b border-border p-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
          Evidence rail
        </p>
        <p className="mt-1 text-sm font-medium">Sources behind this answer</p>
      </div>
      <div className="flex gap-2 overflow-x-auto border-b border-border p-3">
        {citations.map((citation, index) => (
          <button
            key={citation.id}
            type="button"
            aria-label={`Citation ${index + 1}`}
            onClick={() => onSelectCitation(citation.id)}
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md border border-border font-mono text-xs text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              citation.id === selected.id &&
                "border-primary bg-primary text-primary-foreground"
            )}
          >
            {index + 1}
          </button>
        ))}
      </div>
      <div className="space-y-5 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="max-w-full truncate text-sm font-medium">
              {selected.filename}
            </p>
            <Badge variant="outline" className="font-mono text-[10px]">
              Page {selected.pageNumber}
            </Badge>
          </div>
          {selected.score !== null && (
            <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-accent">
              {Math.round(selected.score * 100)}% match
            </p>
          )}
        </div>
        <blockquote className="relative rounded-lg border border-border bg-muted/35 p-4 pl-9 text-sm leading-6 text-foreground/85">
          <QuoteIcon className="absolute top-4 left-3 size-4 text-primary" />
          {selected.passage}
        </blockquote>
        <p className="font-mono text-[10px] text-muted-foreground">
          {selected.chunkId}
        </p>
      </div>
    </aside>
  )
}
