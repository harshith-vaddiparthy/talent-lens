"use client"

import * as React from "react"
import { ShieldCheckIcon, SparklesIcon } from "lucide-react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ConversationThread } from "@/components/chat/conversation-thread"
import { EvidenceRail } from "@/components/chat/evidence-rail"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type {
  ChatAttachment,
  ChatMessage,
  Citation,
  RagProvider,
} from "@/lib/rag/contracts"

const promptSuggestions = [
  "Summarize the most important policy changes",
  "Find retention risks and supporting evidence",
  "Compare manager and employee responsibilities",
]

type ChatState = {
  prompt: string
  provider: RagProvider
  attachment: (ChatAttachment & { file: File }) | null
  messages: ChatMessage[]
  citations: Citation[]
  selectedCitationId: string | null
  streamStatus: "idle" | "streaming" | "failed"
}

type ChatAction =
  | { type: "prompt.changed"; prompt: string }
  | { type: "provider.changed"; provider: RagProvider }
  | { type: "attachment.selected"; file: File }
  | { type: "attachment.removed" }
  | { type: "citation.selected"; id: string }

const initialState: ChatState = {
  prompt: "",
  provider: "openai",
  attachment: null,
  messages: [],
  citations: [],
  selectedCitationId: null,
  streamStatus: "idle",
}

function reducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "prompt.changed":
      return { ...state, prompt: action.prompt }
    case "provider.changed":
      return state.attachment
        ? state
        : { ...state, provider: action.provider }
    case "attachment.selected":
      return {
        ...state,
        attachment: {
          file: action.file,
          filename: action.file.name,
          size: action.file.size,
          status: "indexing",
        },
      }
    case "attachment.removed":
      return { ...state, attachment: null }
    case "citation.selected":
      return { ...state, selectedCitationId: action.id }
  }
}

export function ChatWorkspace() {
  const [state, dispatch] = React.useReducer(reducer, initialState)
  const hasConversation = state.messages.length > 0

  React.useEffect(() => {
    const serializableState = {
      prompt: state.prompt,
      provider: state.provider,
      attachment: state.attachment
        ? {
            filename: state.attachment.filename,
            size: state.attachment.size,
            status: state.attachment.status,
            error: state.attachment.error,
          }
        : null,
      messages: state.messages,
      citations: state.citations,
      selectedCitationId: state.selectedCitationId,
    }

    sessionStorage.setItem(
      "talent-lens:chat:v1",
      JSON.stringify(serializableState)
    )
  }, [state])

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

      {hasConversation ? (
        <main className="grid flex-1 gap-6 overflow-hidden p-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-6">
          <section className="flex min-h-0 flex-col">
            <div className="flex-1 overflow-y-auto px-1 py-4 lg:px-6">
              <ConversationThread
                messages={state.messages}
                citations={state.citations}
                onSelectCitation={(id) =>
                  dispatch({ type: "citation.selected", id })
                }
              />
            </div>
            <ChatComposer
              prompt={state.prompt}
              provider={state.provider}
              attachment={state.attachment}
              isStreaming={state.streamStatus === "streaming"}
              onPromptChange={(prompt) =>
                dispatch({ type: "prompt.changed", prompt })
              }
              onProviderChange={(provider) =>
                dispatch({ type: "provider.changed", provider })
              }
              onFileSelected={(file) =>
                dispatch({ type: "attachment.selected", file })
              }
              onRemoveAttachment={() =>
                dispatch({ type: "attachment.removed" })
              }
              onSubmit={() => undefined}
            />
          </section>
          <EvidenceRail
            citations={state.citations}
            selectedCitationId={state.selectedCitationId}
            onSelectCitation={(id) =>
              dispatch({ type: "citation.selected", id })
            }
          />
        </main>
      ) : (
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

            <ChatComposer
              prompt={state.prompt}
              provider={state.provider}
              attachment={state.attachment}
              isStreaming={state.streamStatus === "streaming"}
              onPromptChange={(prompt) =>
                dispatch({ type: "prompt.changed", prompt })
              }
              onProviderChange={(provider) =>
                dispatch({ type: "provider.changed", provider })
              }
              onFileSelected={(file) =>
                dispatch({ type: "attachment.selected", file })
              }
              onRemoveAttachment={() =>
                dispatch({ type: "attachment.removed" })
              }
              onSubmit={() => undefined}
            />

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {promptSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() =>
                    dispatch({ type: "prompt.changed", prompt: suggestion })
                  }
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
      )}
    </div>
  )
}
