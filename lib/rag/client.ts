import type {
  Conversation,
  DocumentReady,
  ProviderHealthResponse,
  RagErrorCode,
  RagProvider,
  StreamEvent,
} from "@/lib/rag/contracts"

const errorCodes = new Set<RagErrorCode>([
  "invalid_pdf",
  "encrypted_pdf",
  "pdf_too_large",
  "pdf_too_long",
  "image_only_pdf",
  "provider_unavailable",
  "conversation_not_found",
  "document_already_exists",
  "document_not_ready",
  "insufficient_evidence",
  "upstream_unavailable",
])

export class RagClientError extends Error {
  constructor(
    message: string,
    public readonly code: RagErrorCode = "upstream_unavailable",
    public readonly retryable = true,
    public readonly status = 0
  ) {
    super(message)
    this.name = "RagClientError"
  }
}

export async function getProviderHealth(): Promise<ProviderHealthResponse> {
  return requestJson("/api/rag/health", {}, parseProviderHealth)
}

export async function createConversation(
  provider: RagProvider
): Promise<Conversation> {
  return requestJson(
    "/api/rag/conversations",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider }),
    },
    parseConversation
  )
}

export async function uploadDocument(
  id: string,
  file: File
): Promise<DocumentReady> {
  const formData = new FormData()
  formData.set("file", file)
  return requestJson(
    `/api/rag/conversations/${encodeURIComponent(id)}/documents`,
    { method: "POST", body: formData },
    parseDocumentReady
  )
}

export async function streamMessage(
  id: string,
  prompt: string,
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(
    `/api/rag/conversations/${encodeURIComponent(id)}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
      signal,
    }
  )
  if (!response.ok) throw await responseError(response)
  if (!response.body) {
    throw new RagClientError("The answer stream did not start.")
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffered = ""
  while (true) {
    const { done, value } = await reader.read()
    buffered += decoder.decode(value, { stream: !done })
    const lines = buffered.split("\n")
    buffered = lines.pop() ?? ""
    for (const line of lines) emitLine(line, onEvent)
    if (done) break
  }
  if (buffered.trim()) emitLine(buffered, onEvent)
}

export async function deleteConversation(id: string): Promise<void> {
  const response = await fetch(
    `/api/rag/conversations/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  )
  if (!response.ok) throw await responseError(response)
}

async function requestJson<T>(
  input: string,
  init: RequestInit,
  parse: (value: unknown) => T
): Promise<T> {
  const response = await fetch(input, init)
  if (!response.ok) throw await responseError(response)
  try {
    return parse(await response.json())
  } catch (error) {
    if (error instanceof RagClientError) throw error
    throw new RagClientError("The RAG service returned an invalid response.")
  }
}

async function responseError(response: Response): Promise<RagClientError> {
  try {
    const value = await response.json()
    if (isRecord(value) && isRecord(value.error)) {
      const { code, message, retryable } = value.error
      if (
        isErrorCode(code) &&
        typeof message === "string" &&
        typeof retryable === "boolean"
      ) {
        return new RagClientError(
          message,
          code,
          retryable,
          response.status
        )
      }
    }
  } catch {
    // The stable fallback below intentionally hides upstream response details.
  }
  return new RagClientError(
    "The RAG service returned an unexpected response.",
    "upstream_unavailable",
    true,
    response.status
  )
}

function emitLine(
  line: string,
  onEvent: (event: StreamEvent) => void
) {
  if (!line.trim()) return
  try {
    onEvent(parseStreamEvent(JSON.parse(line)))
  } catch (error) {
    if (error instanceof RagClientError) throw error
    throw new RagClientError("The answer stream contained invalid data.")
  }
}

function parseProviderHealth(value: unknown): ProviderHealthResponse {
  if (
    !isRecord(value) ||
    value.service !== "ok" ||
    !isRecord(value.providers)
  ) {
    throw new RagClientError("Provider health is unavailable.")
  }
  const openai = parseProviderStatus(value.providers.openai)
  const ollama = parseProviderStatus(value.providers.ollama)
  return { service: "ok", providers: { openai, ollama } }
}

function parseProviderStatus(value: unknown) {
  if (
    !isRecord(value) ||
    typeof value.available !== "boolean" ||
    !(typeof value.reason === "string" || value.reason === null)
  ) {
    throw new RagClientError("Provider health is invalid.")
  }
  return { available: value.available, reason: value.reason }
}

function parseConversation(value: unknown): Conversation {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !isProvider(value.provider) ||
    typeof value.expiresAt !== "string"
  ) {
    throw new RagClientError("Conversation creation returned invalid data.")
  }
  return {
    id: value.id,
    provider: value.provider,
    expiresAt: value.expiresAt,
  }
}

function parseDocumentReady(value: unknown): DocumentReady {
  if (
    !isRecord(value) ||
    typeof value.filename !== "string" ||
    typeof value.pageCount !== "number" ||
    typeof value.chunkCount !== "number" ||
    value.status !== "ready"
  ) {
    throw new RagClientError("Document indexing returned invalid data.")
  }
  return {
    filename: value.filename,
    pageCount: value.pageCount,
    chunkCount: value.chunkCount,
    status: "ready",
  }
}

function parseStreamEvent(value: unknown): StreamEvent {
  if (!isRecord(value) || typeof value.type !== "string") {
    throw new RagClientError("The answer stream contained invalid data.")
  }
  if (value.type === "token" && typeof value.text === "string") {
    return { type: "token", text: value.text }
  }
  if (value.type === "complete") return { type: "complete" }
  if (value.type === "sources" && Array.isArray(value.citations)) {
    return { type: "sources", citations: value.citations.map(parseCitation) }
  }
  if (
    value.type === "error" &&
    isErrorCode(value.code) &&
    typeof value.message === "string" &&
    typeof value.retryable === "boolean"
  ) {
    return {
      type: "error",
      code: value.code,
      message: value.message,
      retryable: value.retryable,
    }
  }
  throw new RagClientError("The answer stream contained invalid data.")
}

function parseCitation(value: unknown) {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.filename !== "string" ||
    typeof value.pageNumber !== "number" ||
    typeof value.passage !== "string" ||
    typeof value.chunkId !== "string" ||
    !(typeof value.score === "number" || value.score === null)
  ) {
    throw new RagClientError("The answer stream contained an invalid citation.")
  }
  return {
    id: value.id,
    filename: value.filename,
    pageNumber: value.pageNumber,
    passage: value.passage,
    chunkId: value.chunkId,
    score: value.score,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isProvider(value: unknown): value is RagProvider {
  return value === "openai" || value === "ollama"
}

function isErrorCode(value: unknown): value is RagErrorCode {
  return typeof value === "string" && errorCodes.has(value as RagErrorCode)
}
