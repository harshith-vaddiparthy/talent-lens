"use client"

import * as React from "react"
import { ShieldCheckIcon, SparklesIcon } from "lucide-react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ConversationThread } from "@/components/chat/conversation-thread"
import { EvidenceRail } from "@/components/chat/evidence-rail"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  createConversation,
  deleteConversation,
  getProviderHealth,
  RagClientError,
  streamMessage,
  uploadDocument,
} from "@/lib/rag/client"
import type {
  AttachmentStatus,
  ChatAttachment,
  ChatMessage,
  Citation,
  ProviderHealthResponse,
  RagErrorCode,
  RagProvider,
} from "@/lib/rag/contracts"

const SESSION_KEY = "talent-lens:chat:v1"
const NEW_CHAT_EVENT = "talent-lens:new-chat"
const promptSuggestions = [
  "Summarize the most important policy changes",
  "Find retention risks and supporting evidence",
  "Compare manager and employee responsibilities",
]

type WorkspaceAttachment = ChatAttachment & {
  file?: File
  pageCount?: number
  chunkCount?: number
}

type ChatState = {
  conversationId: string | null
  prompt: string
  provider: RagProvider
  attachment: WorkspaceAttachment | null
  messages: ChatMessage[]
  citations: Citation[]
  selectedCitationId: string | null
  streamStatus: "idle" | "streaming" | "failed"
  activeAssistantId: string | null
  lastPrompt: string | null
  providerHealth: ProviderHealthResponse | null
  workspaceError: string | null
}

type ChatAction =
  | { type: "prompt.changed"; prompt: string }
  | { type: "provider.changed"; provider: RagProvider }
  | { type: "health.loaded"; health: ProviderHealthResponse }
  | { type: "health.failed"; message: string }
  | { type: "session.restored"; state: Partial<ChatState> }
  | { type: "attachment.selected"; file: File }
  | { type: "conversation.created"; id: string }
  | {
      type: "attachment.status"
      status: Exclude<AttachmentStatus, "idle">
      error?: string
      pageCount?: number
      chunkCount?: number
    }
  | { type: "attachment.removed" }
  | {
      type: "message.started"
      prompt: string
      userId: string
      assistantId: string
      appendUser: boolean
    }
  | { type: "sources.received"; citations: Citation[] }
  | { type: "token.received"; text: string }
  | {
      type: "stream.failed"
      code: RagErrorCode
      message: string
      retryable: boolean
    }
  | { type: "stream.completed" }
  | { type: "citation.selected"; id: string }
  | { type: "reset" }

const initialState: ChatState = {
  conversationId: null,
  prompt: "",
  provider: "openai",
  attachment: null,
  messages: [],
  citations: [],
  selectedCitationId: null,
  streamStatus: "idle",
  activeAssistantId: null,
  lastPrompt: null,
  providerHealth: null,
  workspaceError: null,
}

function reducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "prompt.changed":
      return { ...state, prompt: action.prompt }
    case "provider.changed":
      return state.attachment
        ? state
        : { ...state, provider: action.provider, workspaceError: null }
    case "health.loaded":
      return { ...state, providerHealth: action.health, workspaceError: null }
    case "health.failed":
      return { ...state, workspaceError: action.message }
    case "session.restored":
      return { ...state, ...action.state }
    case "attachment.selected":
      return {
        ...state,
        conversationId: null,
        attachment: {
          file: action.file,
          filename: action.file.name,
          size: action.file.size,
          status: "validating",
        },
        citations: [],
        selectedCitationId: null,
        workspaceError: null,
      }
    case "conversation.created":
      return { ...state, conversationId: action.id }
    case "attachment.status":
      return state.attachment
        ? {
            ...state,
            attachment: {
              ...state.attachment,
              status: action.status,
              error: action.error,
              pageCount: action.pageCount ?? state.attachment.pageCount,
              chunkCount: action.chunkCount ?? state.attachment.chunkCount,
            },
          }
        : state
    case "attachment.removed":
      return {
        ...state,
        conversationId: null,
        attachment: null,
        citations: [],
        selectedCitationId: null,
        workspaceError: null,
      }
    case "message.started": {
      const nextMessages = action.appendUser
        ? [
            ...state.messages,
            {
              id: action.userId,
              role: "user" as const,
              content: action.prompt,
              status: "complete" as const,
            },
          ]
        : state.messages
      return {
        ...state,
        prompt: "",
        messages: [
          ...nextMessages,
          {
            id: action.assistantId,
            role: "assistant",
            content: "",
            status: "streaming",
          },
        ],
        streamStatus: "streaming",
        activeAssistantId: action.assistantId,
        lastPrompt: action.prompt,
        workspaceError: null,
      }
    }
    case "sources.received": {
      const citations = new Map(
        state.citations.map((citation) => [citation.id, citation])
      )
      action.citations.forEach((citation) => citations.set(citation.id, citation))
      return {
        ...state,
        citations: [...citations.values()],
        selectedCitationId: action.citations[0]?.id ?? null,
        messages: updateActiveAssistant(state, (message) => ({
          ...message,
          citationIds: action.citations.map((citation) => citation.id),
        })),
      }
    }
    case "token.received":
      return {
        ...state,
        messages: updateActiveAssistant(state, (message) => ({
          ...message,
          content: message.content + action.text,
        })),
      }
    case "stream.failed": {
      const isGroundedNoAnswer = action.code === "insufficient_evidence"
      return {
        ...state,
        streamStatus: isGroundedNoAnswer ? "idle" : "failed",
        activeAssistantId: null,
        messages: updateActiveAssistant(state, (message) => ({
          ...message,
          content: message.content || action.message,
          status: isGroundedNoAnswer ? "complete" : "failed",
          error: isGroundedNoAnswer ? undefined : action.message,
          retryable: action.retryable,
        })),
      }
    }
    case "stream.completed":
      return {
        ...state,
        streamStatus: "idle",
        activeAssistantId: null,
        messages: updateActiveAssistant(state, (message) => ({
          ...message,
          status: "complete",
        })),
      }
    case "citation.selected":
      return { ...state, selectedCitationId: action.id }
    case "reset":
      return {
        ...initialState,
        providerHealth: state.providerHealth,
      }
  }
}

function updateActiveAssistant(
  state: ChatState,
  update: (message: ChatMessage) => ChatMessage
) {
  return state.messages.map((message) =>
    message.id === state.activeAssistantId ? update(message) : message
  )
}

export function ChatWorkspace() {
  const [state, dispatch] = React.useReducer(reducer, initialState)
  const [storageReady, setStorageReady] = React.useState(false)
  const stateRef = React.useRef(state)
  const uploadVersion = React.useRef(0)
  const streamController = React.useRef<AbortController | null>(null)
  const hasConversation = state.messages.length > 0

  React.useEffect(() => {
    stateRef.current = state
  }, [state])

  React.useEffect(() => {
    try {
      const restored = parseStoredSession(sessionStorage.getItem(SESSION_KEY))
      if (restored) dispatch({ type: "session.restored", state: restored })
    } finally {
      setStorageReady(true)
    }
  }, [])

  React.useEffect(() => {
    if (!storageReady) return
    if (!state.conversationId || !state.attachment) {
      sessionStorage.removeItem(SESSION_KEY)
      return
    }
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        conversationId: state.conversationId,
        provider: state.provider,
        attachment: {
          filename: state.attachment.filename,
          size: state.attachment.size,
          status: state.attachment.status,
          error: state.attachment.error,
          pageCount: state.attachment.pageCount,
          chunkCount: state.attachment.chunkCount,
        },
      })
    )
  }, [state.conversationId, state.provider, state.attachment, storageReady])

  React.useEffect(() => {
    getProviderHealth()
      .then((health) => dispatch({ type: "health.loaded", health }))
      .catch(() =>
        dispatch({
          type: "health.failed",
          message: "Start the local RAG service to upload and chat.",
        })
      )
  }, [])

  const resetChat = React.useCallback(async () => {
    uploadVersion.current += 1
    streamController.current?.abort()
    const conversationId = stateRef.current.conversationId
    dispatch({ type: "reset" })
    sessionStorage.removeItem(SESSION_KEY)
    if (conversationId) {
      try {
        await deleteConversation(conversationId)
      } catch {
        // The server-side expiry remains the final cleanup boundary.
      }
    }
  }, [])

  React.useEffect(() => {
    const handleNewChat = () => void resetChat()
    window.addEventListener(NEW_CHAT_EVENT, handleNewChat)
    return () => window.removeEventListener(NEW_CHAT_EVENT, handleNewChat)
  }, [resetChat])

  async function handleFileSelected(file: File) {
    const operation = ++uploadVersion.current
    streamController.current?.abort()
    const previousConversationId = stateRef.current.conversationId
    dispatch({ type: "attachment.selected", file })

    if (previousConversationId && stateRef.current.messages.length === 0) {
      try {
        await deleteConversation(previousConversationId)
      } catch (error) {
        if (operation !== uploadVersion.current) return
        dispatch({
          type: "attachment.status",
          status: "failed",
          error: errorMessage(error),
        })
        return
      }
    }

    try {
      const selectedProvider = stateRef.current.provider
      const health = stateRef.current.providerHealth?.providers[selectedProvider]
      if (health && !health.available) {
        throw new RagClientError(
          health.reason ?? `${selectedProvider} is unavailable.`,
          "provider_unavailable",
          false
        )
      }
      const conversation = await createConversation(selectedProvider)
      if (operation !== uploadVersion.current) {
        await deleteConversation(conversation.id).catch(() => undefined)
        return
      }
      dispatch({ type: "conversation.created", id: conversation.id })
      dispatch({ type: "attachment.status", status: "extracting" })
      dispatch({ type: "attachment.status", status: "indexing" })
      const document = await uploadDocument(conversation.id, file)
      if (operation !== uploadVersion.current) {
        await deleteConversation(conversation.id).catch(() => undefined)
        return
      }
      dispatch({
        type: "attachment.status",
        status: "ready",
        pageCount: document.pageCount,
        chunkCount: document.chunkCount,
      })
    } catch (error) {
      if (operation !== uploadVersion.current) return
      dispatch({
        type: "attachment.status",
        status: "failed",
        error: errorMessage(error),
      })
    }
  }

  async function handleRemoveAttachment() {
    uploadVersion.current += 1
    streamController.current?.abort()
    const conversationId = stateRef.current.conversationId
    dispatch({ type: "attachment.removed" })
    if (conversationId) {
      try {
        await deleteConversation(conversationId)
      } catch {
        // The 24-hour server expiry still removes an unreachable conversation.
      }
    }
  }

  async function sendPrompt(prompt: string, appendUser = true) {
    const conversationId = stateRef.current.conversationId
    if (!conversationId || stateRef.current.attachment?.status !== "ready") return
    const controller = new AbortController()
    streamController.current?.abort()
    streamController.current = controller
    dispatch({
      type: "message.started",
      prompt,
      userId: newId(),
      assistantId: newId(),
      appendUser,
    })

    try {
      await streamMessage(
        conversationId,
        prompt,
        (event) => {
          if (event.type === "sources") {
            dispatch({ type: "sources.received", citations: event.citations })
          } else if (event.type === "token") {
            dispatch({ type: "token.received", text: event.text })
          } else if (event.type === "complete") {
            dispatch({ type: "stream.completed" })
          } else {
            dispatch({
              type: "stream.failed",
              code: event.code,
              message: event.message,
              retryable: event.retryable,
            })
          }
        },
        controller.signal
      )
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      dispatch({
        type: "stream.failed",
        code:
          error instanceof RagClientError
            ? error.code
            : "upstream_unavailable",
        message: errorMessage(error),
        retryable:
          error instanceof RagClientError ? error.retryable : true,
      })
    }
  }

  const composer = (
    <ChatComposer
      prompt={state.prompt}
      provider={state.provider}
      providerHealth={state.providerHealth}
      attachment={state.attachment}
      isStreaming={state.streamStatus === "streaming"}
      canRemoveAttachment={state.messages.length === 0}
      onPromptChange={(prompt) => dispatch({ type: "prompt.changed", prompt })}
      onProviderChange={(provider) =>
        dispatch({ type: "provider.changed", provider })
      }
      onFileSelected={(file) => void handleFileSelected(file)}
      onRemoveAttachment={() => void handleRemoveAttachment()}
      onSubmit={() => void sendPrompt(stateRef.current.prompt.trim())}
    />
  )

  return (
    <div className="flex min-h-svh flex-1 flex-col bg-background">
      <header className="flex h-(--header-height) shrink-0 items-center border-b border-border/70 px-4 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-3 h-4" />
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">
            {state.attachment?.filename ?? "New conversation"}
          </span>
          <span className="hidden rounded-full border border-accent/25 bg-accent/8 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent sm:inline-flex">
            {state.provider} · private workspace
          </span>
        </div>
      </header>

      {hasConversation ? (
        <main className="grid flex-1 gap-6 overflow-hidden p-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-6">
          <section className="flex min-h-0 flex-col">
            <div className="flex-1 overflow-y-auto px-1 py-4 lg:px-6">
              <ConversationThread
                messages={state.messages}
                onSelectCitation={(id) =>
                  dispatch({ type: "citation.selected", id })
                }
                onRetry={() =>
                  state.lastPrompt && void sendPrompt(state.lastPrompt, false)
                }
              />
            </div>
            {state.workspaceError && (
              <p role="alert" className="mb-2 text-xs text-destructive">
                {state.workspaceError}
              </p>
            )}
            {composer}
          </section>
          <EvidenceRail
            citations={state.citations}
            selectedCitationId={state.selectedCitationId}
            onSelectCitation={(id) => dispatch({ type: "citation.selected", id })}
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

            {state.workspaceError && (
              <p role="alert" className="mb-3 text-center text-xs text-destructive">
                {state.workspaceError}
              </p>
            )}
            {composer}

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

function newId() {
  return globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The RAG service is not available right now."
}

function parseStoredSession(value: string | null): Partial<ChatState> | null {
  if (!value) return null
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>
    const attachment = parsed.attachment as Record<string, unknown> | undefined
    if (
      typeof parsed.conversationId !== "string" ||
      (parsed.provider !== "openai" && parsed.provider !== "ollama") ||
      !attachment ||
      typeof attachment.filename !== "string" ||
      typeof attachment.size !== "number" ||
      (attachment.status !== "ready" && attachment.status !== "failed")
    ) {
      return null
    }
    return {
      conversationId: parsed.conversationId,
      provider: parsed.provider,
      attachment: {
        filename: attachment.filename,
        size: attachment.size,
        status: attachment.status,
        error:
          typeof attachment.error === "string" ? attachment.error : undefined,
        pageCount:
          typeof attachment.pageCount === "number"
            ? attachment.pageCount
            : undefined,
        chunkCount:
          typeof attachment.chunkCount === "number"
            ? attachment.chunkCount
            : undefined,
      },
    }
  } catch {
    return null
  }
}
