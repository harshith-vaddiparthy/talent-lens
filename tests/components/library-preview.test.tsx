import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { LibraryPreview } from "@/components/library/library-preview"
import { SidebarProvider } from "@/components/ui/sidebar"

describe("LibraryPreview", () => {
  it("filters disclosed demonstration documents without enabling persistence", async () => {
    const user = userEvent.setup()

    render(
      <SidebarProvider>
        <LibraryPreview />
      </SidebarProvider>
    )

    expect(screen.getByText(/Workspace Library preview/i)).toBeVisible()
    expect(
      screen.getByRole("button", { name: /Add to library/i })
    ).toBeDisabled()

    await user.type(screen.getByRole("searchbox"), "Retention")

    expect(screen.getByText("Retention analysis Q2.pdf")).toBeVisible()
    expect(
      screen.queryByText("Employee handbook 2026.pdf")
    ).not.toBeInTheDocument()
  })
})
