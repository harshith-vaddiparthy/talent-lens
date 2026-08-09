import * as React from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { EvidenceRail } from "@/components/chat/evidence-rail"
import type { Citation } from "@/lib/rag/contracts"

const citations: Citation[] = [
  {
    id: "source-1",
    filename: "handbook.pdf",
    pageNumber: 4,
    passage: "Employees receive twenty days of annual leave.",
    chunkId: "chunk-1",
    score: 0.84,
  },
  {
    id: "source-2",
    filename: "retention.pdf",
    pageNumber: 12,
    passage: "Manager quality is the strongest voluntary attrition signal.",
    chunkId: "chunk-2",
    score: 0.92,
  },
]

function EvidenceHarness() {
  const [selectedId, setSelectedId] = React.useState(citations[0].id)

  return (
    <EvidenceRail
      citations={citations}
      selectedCitationId={selectedId}
      onSelectCitation={setSelectedId}
    />
  )
}

describe("EvidenceRail", () => {
  it("keeps the selected citation and its proof together", async () => {
    const user = userEvent.setup()
    render(<EvidenceHarness />)

    await user.click(screen.getByRole("button", { name: "Citation 2" }))

    expect(screen.getByText("retention.pdf")).toBeVisible()
    expect(screen.getByText("Page 12")).toBeVisible()
    expect(
      screen.getByText(
        "Manager quality is the strongest voluntary attrition signal."
      )
    ).toBeVisible()
    expect(screen.getByText("92% match")).toBeVisible()
  })
})
