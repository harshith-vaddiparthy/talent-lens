import {
  CircleAlertIcon,
  CircleCheckIcon,
  FileTextIcon,
  LoaderCircleIcon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import type { ChatAttachment } from "@/lib/rag/contracts"
import { cn } from "@/lib/utils"

const statusLabels: Record<ChatAttachment["status"], string> = {
  validating: "Validating",
  extracting: "Extracting",
  indexing: "Indexing",
  ready: "Ready",
  failed: "Failed",
}

export function AttachmentChip({
  attachment,
  onRemove,
  removable = true,
}: {
  attachment: ChatAttachment
  onRemove: () => void
  removable?: boolean
}) {
  const isPending = ["validating", "extracting", "indexing"].includes(
    attachment.status
  )

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-xl border border-border bg-muted/35 px-3 py-2.5",
        attachment.status === "ready" && "border-accent/25 bg-accent/5",
        attachment.status === "failed" &&
          "border-destructive/35 bg-destructive/5"
      )}
      aria-live="polite"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background/70 text-primary">
        <FileTextIcon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{attachment.filename}</p>
        <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {isPending && <LoaderCircleIcon className="size-3 animate-spin" />}
          {attachment.status === "ready" && (
            <CircleCheckIcon className="size-3 text-accent" />
          )}
          {attachment.status === "failed" && (
            <CircleAlertIcon className="size-3 text-destructive" />
          )}
          <span>{statusLabels[attachment.status]}</span>
          <span aria-hidden="true">·</span>
          <span>{formatBytes(attachment.size)}</span>
        </div>
        {attachment.error && (
          <p className="mt-1 text-xs text-destructive">{attachment.error}</p>
        )}
      </div>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={`Remove ${attachment.filename}`}
        onClick={onRemove}
        disabled={!removable}
      >
        <XIcon />
      </Button>
    </div>
  )
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
