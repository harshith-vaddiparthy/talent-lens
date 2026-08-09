import {
  ArrowUpIcon,
  FileTextIcon,
  PaperclipIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

const promptSuggestions = [
  "Summarize the most important policy changes",
  "Find retention risks and supporting evidence",
  "Compare manager and employee responsibilities",
]

export function ChatWorkspace() {
  return (
    <div className="flex min-h-svh flex-1 flex-col bg-background">
      <header className="flex h-(--header-height) shrink-0 items-center border-b border-border/70 px-4 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-3 h-4" />
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">New conversation</span>
          <span className="hidden rounded-full border border-accent/25 bg-accent/8 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent sm:inline-flex">
            Private workspace
          </span>
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12 sm:px-8">
        <div className="pointer-events-none absolute inset-x-[12%] top-[18%] h-48 rounded-full bg-primary/8 blur-3xl" />
        <section className="relative w-full max-w-3xl">
          <div className="mb-9 text-center">
            <div className="mx-auto mb-5 flex size-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary shadow-[0_0_36px_-12px_var(--primary)]">
              <SparklesIcon className="size-5" />
            </div>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.24em] text-accent">
              Evidence-backed HR intelligence
            </p>
            <h1 className="text-balance text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              What would you like to understand about your workforce?
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Attach an HR document, ask a focused question, and inspect the
              exact pages behind every answer.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card/90 p-2 shadow-2xl shadow-black/20 backdrop-blur">
            <textarea
              aria-label="Ask a question about your PDF"
              className="min-h-28 w-full resize-none bg-transparent px-4 py-3 text-base leading-7 outline-none placeholder:text-muted-foreground/70"
              placeholder="Ask a question about your PDF…"
            />
            <div className="flex items-center justify-between gap-3 border-t border-border/70 px-2 pt-2">
              <div className="flex items-center gap-2">
                <Button size="icon" variant="ghost" aria-label="Attach PDF">
                  <PaperclipIcon />
                </Button>
                <span className="hidden items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground sm:flex">
                  <FileTextIcon className="size-3.5" />
                  PDF · 20 MB max
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  OpenAI
                </span>
                <Button size="icon" disabled aria-label="Send question">
                  <ArrowUpIcon />
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {promptSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="rounded-full border border-border bg-card/50 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/35 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <div className="mt-7 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <ShieldCheckIcon className="size-4 text-accent" />
            PDFs belong only to this conversation and expire automatically.
          </div>
        </section>
      </main>
    </div>
  )
}
