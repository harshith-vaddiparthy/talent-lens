import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8")

test("the root route renders chat and local RAG data is ignored", async () => {
  const page = await read("app/page.tsx")
  const sidebar = await read("components/app-sidebar.tsx")
  const gitignore = await read(".gitignore")

  assert.doesNotMatch(page, /redirect\(/)
  assert.match(page, /ChatWorkspace/)
  assert.match(sidebar, /title:\s*["']Library["'],\s*href:\s*["']\/library["']/)
  assert.match(gitignore, /^\/?\.data\/$/m)
})

test("the application is permanently dark and exposes font variables at the root", async () => {
  const layout = await read("app/layout.tsx")
  assert.match(
    layout,
    /<html[^>]+className=\{`\$\{outfit\.variable\} \$\{firaCode\.variable\} dark`\}/
  )
  assert.doesNotMatch(layout, /ThemeProvider|useTheme/)
})

test("Talent Lens branding and demo disclosure are visible", async () => {
  const sidebar = await read("components/app-sidebar.tsx")
  const dashboard = await read("app/dashboard/page.tsx")
  assert.match(sidebar, /Talent Lens/)
  assert.match(dashboard, /Demonstration data/)
})

test("the cyberpunk dark palette is installed", async () => {
  const css = await read("app/globals.css")
  assert.match(css, /\.dark\s*\{/)
  assert.match(css, /--primary:\s*oklch\(0\.6726 0\.2904 341\.4084\)/)
  assert.match(css, /--accent:\s*oklch\(0\.8903 0\.1739 171\.2690\)/)
})
