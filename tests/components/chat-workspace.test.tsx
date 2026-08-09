import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ChatWorkspace } from "@/components/chat/chat-workspace"
import { SidebarProvider } from "@/components/ui/sidebar"
import type { StreamEvent } from "@/lib/rag/contracts"

const rag = vi.hoisted(() => ({
  getProviderHealth: vi.fn(),
  createConversation: vi.fn(),
  uploadDocument: vi.fn(),
  streamMessage: vi.fn(),
  deleteConversation: vi.fn(),
}))

vi.mock("@/lib/rag/client", () => rag)

const conversation = {
  id: "11fba4c0-6ac4-42f0-9d2a-3bdcdcc7e181",
  provider: "openai" as const,
  expiresAt: "2026-08-10T00:00:00Z",
}

function pdfFile() {
  return new File(["%PDF-1.7 policy"], "handbook.pdf", {
    type: "application/pdf",
  })
}

async function renderReadyWorkspace() {
  const user = userEvent.setup()
  renderWorkspace()
  await user.upload(screen.getByLabelText("Attach PDF"), pdfFile())
  await screen.findByText("Ready")
  return user
}

function renderWorkspace() {
  return render(
    <SidebarProvider>
      <ChatWorkspace />
    </SidebarProvider>
  )
}

describe("ChatWorkspace", () => {
  beforeEach(() => {
    sessionStorage.clear()
    rag.getProviderHealth.mockResolvedValue({
      service: "ok",
      providers: {
        openai: { available: true, reason: null },
        ollama: { available: true, reason: null },
      },
    })
    rag.createConversation.mockResolvedValue(conversation)
    rag.uploadDocument.mockResolvedValue({
      filename: "handbook.pdf",
      pageCount: 2,
      chunkCount: 4,
      status: "ready",
    })
    rag.streamMessage.mockResolvedValue(undefined)
    rag.deleteConversation.mockResolvedValue(undefined)
  })

  afterEach(() => vi.clearAllMocks())

  it("creates a provider-locked conversation and uploads the selected PDF", async () => {
    const user = userEvent.setup()
    let finishUpload: ((value: unknown) => void) | undefined
    rag.uploadDocument.mockReturnValue(
      new Promise((resolve) => {
        finishUpload = resolve
      })
    )
    renderWorkspace()

    await user.upload(screen.getByLabelText("Attach PDF"), pdfFile())

    await screen.findByText("Indexing")
    expect(rag.createConversation).toHaveBeenCalledWith("openai")
    expect(rag.uploadDocument).toHaveBeenCalledWith(
      conversation.id,
      expect.objectContaining({ name: "handbook.pdf" })
    )
    await act(async () => {
      finishUpload?.({
        filename: "handbook.pdf",
        pageCount: 2,
        chunkCount: 4,
        status: "ready",
      })
    })
    expect(await screen.findByText("Ready")).toBeVisible()
    expect(screen.getByRole("combobox", { name: "AI provider" })).toBeDisabled()
  })

  it("streams a cited answer and updates the evidence rail", async () => {
    const citation = {
      id: "citation-1",
      filename: "handbook.pdf",
      pageNumber: 2,
      passage: "Employees receive 20 days of paid leave.",
      chunkId: "chunk-1",
      score: 0.91,
    }
    rag.streamMessage.mockImplementation(
      async (
        _id: string,
        _prompt: string,
        onEvent: (event: StreamEvent) => void
      ) => {
        onEvent({ type: "sources", citations: [citation] })
        onEvent({ type: "token", text: "Employees receive " })
        onEvent({ type: "token", text: "20 days [1]." })
        onEvent({ type: "complete" })
      }
    )
    const user = await renderReadyWorkspace()

    await user.type(
      screen.getByLabelText("Ask a question about your PDF"),
      "How much paid leave is available?"
    )
    await user.click(screen.getByRole("button", { name: "Send question" }))

    expect(
      await screen.findByText("Employees receive 20 days [1].")
    ).toBeVisible()
    expect(screen.getByText("Page 2")).toBeVisible()
    expect(screen.getByText(citation.passage)).toBeVisible()
    expect(rag.streamMessage).toHaveBeenCalledWith(
      conversation.id,
      "How much paid leave is available?",
      expect.any(Function),
      expect.any(AbortSignal)
    )
  })

  it("deletes the server conversation when the PDF is removed before chat", async () => {
    const user = await renderReadyWorkspace()

    await user.click(
      screen.getByRole("button", { name: "Remove handbook.pdf" })
    )

    await waitFor(() =>
      expect(rag.deleteConversation).toHaveBeenCalledWith(conversation.id)
    )
    expect(screen.queryByText("handbook.pdf")).not.toBeInTheDocument()
  })

  it("renders the grounded no-answer response", async () => {
    rag.streamMessage.mockImplementation(
      async (
        _id: string,
        _prompt: string,
        onEvent: (event: StreamEvent) => void
      ) => {
        onEvent({
          type: "error",
          code: "insufficient_evidence",
          message: "I couldn't find that in this document.",
          retryable: false,
        })
      }
    )
    const user = await renderReadyWorkspace()

    await user.type(
      screen.getByLabelText("Ask a question about your PDF"),
      "What is the travel policy?"
    )
    await user.click(screen.getByRole("button", { name: "Send question" }))

    expect(
      await screen.findByText("I couldn't find that in this document.")
    ).toBeVisible()
  })

  it("new chat deletes the conversation and clears session state", async () => {
    await renderReadyWorkspace()
    sessionStorage.setItem("talent-lens:chat:v1", "saved")

    act(() => window.dispatchEvent(new Event("talent-lens:new-chat")))

    await waitFor(() =>
      expect(rag.deleteConversation).toHaveBeenCalledWith(conversation.id)
    )
    expect(sessionStorage.getItem("talent-lens:chat:v1")).toBeNull()
    expect(screen.queryByText("handbook.pdf")).not.toBeInTheDocument()
  })
})
