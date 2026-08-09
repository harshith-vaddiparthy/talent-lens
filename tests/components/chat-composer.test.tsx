import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ChatComposer } from "@/components/chat/chat-composer"
import type { ChatAttachment } from "@/lib/rag/contracts"

const readyAttachment: ChatAttachment = {
  filename: "handbook.pdf",
  size: 1024,
  status: "ready",
}

function renderComposer(
  overrides: Partial<React.ComponentProps<typeof ChatComposer>> = {}
) {
  const props: React.ComponentProps<typeof ChatComposer> = {
    prompt: "",
    provider: "openai",
    attachment: null,
    isStreaming: false,
    onPromptChange: vi.fn(),
    onProviderChange: vi.fn(),
    onFileSelected: vi.fn(),
    onRemoveAttachment: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  }

  render(<ChatComposer {...props} />)
  return props
}

describe("ChatComposer", () => {
  it("disables send when the prompt is empty", () => {
    renderComposer({ attachment: readyAttachment })

    expect(screen.getByRole("button", { name: "Send question" })).toBeDisabled()
  })

  it("disables send until a PDF is ready", () => {
    renderComposer({ prompt: "Summarize the leave policy" })

    expect(screen.getByRole("button", { name: "Send question" })).toBeDisabled()
  })

  it("rejects a non-PDF locally", () => {
    const props = renderComposer()
    const file = new File(["notes"], "notes.txt", { type: "text/plain" })

    fireEvent.change(screen.getByLabelText("Attach PDF"), {
      target: { files: [file] },
    })

    expect(screen.getByRole("alert")).toHaveTextContent("Choose a PDF file")
    expect(props.onFileSelected).not.toHaveBeenCalled()
  })

  it("rejects a PDF over 20 MB locally", async () => {
    const user = userEvent.setup()
    const props = renderComposer()
    const file = new File(["%PDF-1.7"], "large.pdf", {
      type: "application/pdf",
    })
    Object.defineProperty(file, "size", { value: 20 * 1024 * 1024 + 1 })

    await user.upload(screen.getByLabelText("Attach PDF"), file)

    expect(screen.getByRole("alert")).toHaveTextContent("20 MB or smaller")
    expect(props.onFileSelected).not.toHaveBeenCalled()
  })

  it("locks the provider after document processing starts", () => {
    renderComposer({
      attachment: {
        filename: "handbook.pdf",
        size: 1024,
        status: "indexing",
      },
    })

    expect(screen.getByRole("combobox", { name: "AI provider" })).toBeDisabled()
  })

  it("passes a valid PDF to the workspace", async () => {
    const user = userEvent.setup()
    const props = renderComposer()
    const file = new File(["%PDF-1.7"], "handbook.pdf", {
      type: "application/pdf",
    })

    await user.upload(screen.getByLabelText("Attach PDF"), file)

    expect(props.onFileSelected).toHaveBeenCalledWith(file)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})
