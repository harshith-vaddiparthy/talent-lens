import { afterEach, describe, expect, it, vi } from "vitest"

import {
  RagClientError,
  streamMessage,
  uploadDocument,
} from "@/lib/rag/client"
import type { StreamEvent } from "@/lib/rag/contracts"

afterEach(() => vi.unstubAllGlobals())

describe("RAG browser client", () => {
  it("parses NDJSON events split across network chunks", async () => {
    const encoder = new TextEncoder()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            '{"type":"sources","citations":[{"id":"c1","filename":"handbook.pdf","pageNumber":2,'
          )
        )
        controller.enqueue(
          encoder.encode(
            '"passage":"Policy text","chunkId":"ch1","score":0.9}]}\n{"type":"token","text":"Answer"}\n'
          )
        )
        controller.enqueue(encoder.encode('{"type":"complete"}\n'))
        controller.close()
      },
    })
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(body, { status: 200 }))
    )
    const events: StreamEvent[] = []

    await streamMessage("conversation", "Question", (event) =>
      events.push(event)
    )

    expect(events.map((event) => event.type)).toEqual([
      "sources",
      "token",
      "complete",
    ])
  })

  it("turns malformed stream data into a stable client error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response('{"type":"token","text":4}\n', { status: 200 })
      )
    )

    await expect(
      streamMessage("conversation", "Question", () => undefined)
    ).rejects.toBeInstanceOf(RagClientError)
  })

  it("lets fetch set the multipart upload boundary", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        filename: "handbook.pdf",
        pageCount: 1,
        chunkCount: 1,
        status: "ready",
      })
    )
    vi.stubGlobal("fetch", fetchMock)

    await uploadDocument(
      "conversation",
      new File(["%PDF-1.7"], "handbook.pdf", {
        type: "application/pdf",
      })
    )

    expect(fetchMock.mock.calls[0][1].body).toBeInstanceOf(FormData)
    expect(fetchMock.mock.calls[0][1].headers).toBeUndefined()
  })
})
