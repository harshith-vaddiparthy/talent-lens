export type RagProvider = "openai" | "ollama"

export type AttachmentStatus =
  | "idle"
  | "validating"
  | "extracting"
  | "indexing"
  | "ready"
  | "failed"

export type ChatAttachment = {
  filename: string
  size: number
  status: Exclude<AttachmentStatus, "idle">
  error?: string
}

export type Conversation = {
  id: string
  provider: RagProvider
  expiresAt: string
}

export type DocumentReady = {
  filename: string
  pageCount: number
  chunkCount: number
  status: "ready"
}

export type ProviderHealthResponse = {
  service: "ok"
  providers: Record<
    RagProvider,
    {
      available: boolean
      reason: string | null
    }
  >
}

export type Citation = {
  id: string
  filename: string
  pageNumber: number
  passage: string
  chunkId: string
  score: number | null
}

export type ChatMessage = {
  id: string
  role: "user" | "assistant"
  content: string
  status: "complete" | "streaming" | "failed"
  citationIds?: string[]
  error?: string
  retryable?: boolean
}

export type RagErrorCode =
  | "invalid_pdf"
  | "encrypted_pdf"
  | "pdf_too_large"
  | "pdf_too_long"
  | "image_only_pdf"
  | "provider_unavailable"
  | "conversation_not_found"
  | "document_already_exists"
  | "document_not_ready"
  | "insufficient_evidence"
  | "upstream_unavailable"

export type StreamEvent =
  | { type: "sources"; citations: Citation[] }
  | { type: "token"; text: string }
  | { type: "complete" }
  | {
      type: "error"
      code: RagErrorCode
      message: string
      retryable: boolean
    }
