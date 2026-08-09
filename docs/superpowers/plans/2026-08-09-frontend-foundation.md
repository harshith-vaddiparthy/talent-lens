# Talent Lens Frontend Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and locally verify a dark-only Talent Lens dashboard using the shadcn `dashboard-01` block and TweakCN cyberpunk theme.

**Architecture:** A single Next.js App Router application lives at the repository root. The generated shadcn dashboard provides the initial application shell, while small explicit changes enforce the dark-only product contract, route the root URL to the dashboard, and label all initial data as demonstration content.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Recharts, TanStack Table, pnpm, Node.js built-in test runner

---

## File Map

- `package.json` — project scripts, dependencies, and supported Node.js range.
- `pnpm-lock.yaml` — reproducible dependency graph.
- `.nvmrc` — active LTS runtime expected by contributors.
- `.gitignore` — framework artifacts, secrets, and local visual-companion files.
- `app/layout.tsx` — global metadata and permanent dark-mode root class.
- `app/page.tsx` — server-side redirect from `/` to `/dashboard`.
- `app/globals.css` — Tailwind setup plus TweakCN cyberpunk variables.
- `app/dashboard/page.tsx` — installed dashboard composition and demo disclosure.
- `app/dashboard/data.json` — temporary shadcn sample rows.
- `components/app-sidebar.tsx` — Talent Lens identity and initial navigation.
- `components/site-header.tsx` — visible dashboard title and demo label.
- `components/section-cards.tsx` — temporary KPI cards supplied by the block.
- `components/chart-area-interactive.tsx` — temporary chart supplied by the block.
- `components/data-table.tsx` — temporary interactive table supplied by the block.
- `components/ui/*` — shadcn component primitives required by the dashboard.
- `components.json` — shadcn registry configuration.
- `tests/frontend-contract.test.mjs` — static contract tests for branding, routing, and dark-only behavior.

### Task 1: Scaffold the Root Next.js Application

**Files:**
- Create: `package.json`
- Create: `pnpm-lock.yaml`
- Create: `.gitignore`
- Create: `.nvmrc`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `postcss.config.mjs`
- Create: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `app/globals.css`
- Create: `public/*`

- [ ] **Step 1: Generate a clean reference scaffold outside the repository**

Run:

```bash
scaffold_dir="$(mktemp -d /tmp/talent-lens-next.XXXXXX)"
pnpm create next-app@latest "$scaffold_dir/app" \
  --typescript --tailwind --eslint --app --use-pnpm \
  --import-alias '@/*' --no-src-dir --yes
```

Expected: `Success! Created app` with no changes to the repository.

- [ ] **Step 2: Copy only the generated application files into the repository**

Run from the repository root:

```bash
rsync -a --exclude '.git' --exclude '.gitignore' --exclude 'node_modules' "$scaffold_dir/app/" ./
```

Expected: existing `docs/` and `.git/` remain intact; the root contains the generated Next.js files.

- [ ] **Step 3: Pin the supported runtime and add verification scripts**

Modify `package.json` to include:

```json
{
  "engines": {
    "node": ">=22 <25"
  },
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "node --test tests/*.test.mjs"
  }
}
```

Create `.nvmrc` with:

```text
22
```

Replace `.gitignore` with the framework exclusions plus the worktree and secret exclusions:

```text
# dependencies
/node_modules
/.pnp
.pnp.*
.yarn/*
!.yarn/patches
!.yarn/plugins
!.yarn/releases
!.yarn/versions

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*

# local environments and worktrees
.superpowers/
.worktrees/
.env
.env.*
!.env.example

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
```

- [ ] **Step 4: Install the scaffold dependencies**

Run:

```bash
pnpm install
```

Expected: installation completes and `pnpm-lock.yaml` is current.

- [ ] **Step 5: Verify the untouched scaffold**

Run:

```bash
pnpm lint
pnpm typecheck
```

Expected: both commands exit 0.

- [ ] **Step 6: Commit the scaffold**

```bash
git add .gitignore .nvmrc app next.config.ts package.json pnpm-lock.yaml postcss.config.mjs public tsconfig.json
git commit -m "chore: scaffold Talent Lens web app"
```

### Task 2: Install shadcn and the Requested Registries

**Files:**
- Create: `components.json`
- Create: `lib/utils.ts`
- Create: `app/dashboard/page.tsx`
- Create: `app/dashboard/data.json`
- Create: `components/*.tsx`
- Create: `components/ui/*.tsx`
- Modify: `app/globals.css`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: Initialize shadcn for the existing Next.js application**

Run:

```bash
pnpm dlx shadcn@latest init --defaults
```

Expected: `components.json` and `lib/utils.ts` are created using the New York style and CSS variables.

- [ ] **Step 2: Run the requested dashboard registry command**

Run:

```bash
npx shadcn@latest add dashboard-01 --yes
```

Expected: `/dashboard` page, dashboard components, UI primitives, and dashboard dependencies are added.

- [ ] **Step 3: Run the requested TweakCN theme command**

Run:

```bash
pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/cyberpunk.json --yes
```

Expected: the cyberpunk CSS variables, Outfit font family, Fira Code font family, and theme shadows are merged into `app/globals.css`.

- [ ] **Step 4: Inspect registry changes before editing**

Run:

```bash
git status --short
git diff --stat
git diff --check
```

Expected: no whitespace errors and no files outside the approved frontend surface.

- [ ] **Step 5: Verify the installed block compiles before customization**

Run:

```bash
pnpm typecheck
```

Expected: exits 0. If registry/version drift causes an error, fix only the incompatible generated import or type and rerun.

- [ ] **Step 6: Commit the registry baseline**

```bash
git add app components components.json hooks lib package.json pnpm-lock.yaml
git commit -m "feat: add shadcn dashboard and cyberpunk theme"
```

### Task 3: Write the Frontend Contract Test

**Files:**
- Create: `tests/frontend-contract.test.mjs`

- [ ] **Step 1: Add tests for the approved product contract**

Create `tests/frontend-contract.test.mjs`:

```js
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8")

test("the root route redirects to the dashboard", async () => {
  const page = await read("app/page.tsx")
  assert.match(page, /redirect\(["']\/dashboard["']\)/)
})

test("the application is permanently dark", async () => {
  const layout = await read("app/layout.tsx")
  assert.match(layout, /<html[^>]+className=["']dark["']/)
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
```

- [ ] **Step 2: Run the test and verify it fails before customization**

Run:

```bash
pnpm test
```

Expected: failures for the root redirect, permanent dark class, Talent Lens branding, and demonstration disclosure.

- [ ] **Step 3: Commit the failing contract test**

```bash
git add tests/frontend-contract.test.mjs package.json
git commit -m "test: define frontend foundation contract"
```

### Task 4: Apply Talent Lens Branding and Dark-Only Behavior

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`
- Modify: `app/dashboard/page.tsx`
- Modify: `components/app-sidebar.tsx`
- Modify: `components/site-header.tsx`

- [ ] **Step 1: Make the root route redirect to the dashboard**

Replace `app/page.tsx` with:

```tsx
import { redirect } from "next/navigation"

export default function Home() {
  redirect("/dashboard")
}
```

- [ ] **Step 2: Enforce dark mode and set application metadata**

In `app/layout.tsx`, set:

```tsx
export const metadata: Metadata = {
  title: "Talent Lens",
  description: "Evidence-backed workforce intelligence for enterprise HR teams.",
}
```

Render the root element as:

```tsx
<html lang="en" className="dark">
```

Do not add a theme provider, theme script, or toggle.

- [ ] **Step 3: Replace the generated company identity**

In `components/app-sidebar.tsx`, replace the generated company label with:

```tsx
<span className="text-base font-semibold tracking-tight">Talent Lens</span>
```

Keep the generated responsive sidebar behavior intact.

- [ ] **Step 4: Add a visible demonstration disclosure**

At the beginning of the dashboard content in `app/dashboard/page.tsx`, add:

```tsx
<div className="mx-4 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-muted-foreground lg:mx-6">
  <span className="font-medium text-foreground">Demonstration data.</span>{" "}
  This first dashboard validates the Talent Lens layout and visual system. It is not connected to employee records.
</div>
```

- [ ] **Step 5: Give the header the correct product context**

In `components/site-header.tsx`, render the page label `Workforce intelligence` and retain the sidebar trigger.

- [ ] **Step 6: Run the contract test and verify it passes**

Run:

```bash
pnpm test
```

Expected: four tests pass.

- [ ] **Step 7: Run static verification**

Run:

```bash
pnpm lint
pnpm typecheck
```

Expected: both exit 0.

- [ ] **Step 8: Commit the product shell**

```bash
git add app components tests
git commit -m "feat: brand the dark Talent Lens dashboard"
```

### Task 5: Build and Browser-Verify the Dashboard

**Files:**
- Modify only if verification exposes a defect in an approved frontend file.

- [ ] **Step 1: Run the production build**

Run:

```bash
pnpm build
```

Expected: Next.js reports successful compilation and static generation for `/dashboard`.

- [ ] **Step 2: Start the development server**

Run:

```bash
pnpm dev
```

Expected: server listens on `http://localhost:3000` without runtime errors.

- [ ] **Step 3: Verify root routing and HTTP health**

Run:

```bash
curl -sS -o /dev/null -w '%{http_code} %{url_effective}\n' -L http://localhost:3000/
```

Expected: `200 http://localhost:3000/dashboard` or an equivalent trailing-slash URL.

- [ ] **Step 4: Open and inspect the desktop dashboard**

Open `http://localhost:3000/dashboard` in the in-app browser at a desktop viewport. Verify:

- Talent Lens is visible in the sidebar.
- The dashboard is dark with magenta and mint/cyan accents.
- The demo disclosure is visible.
- Cards, chart, and table do not overlap or overflow.
- Browser console contains no application errors.

- [ ] **Step 5: Inspect a narrow viewport**

Resize to approximately 390 x 844. Verify:

- Sidebar collapses behind its trigger.
- Header and disclosure remain readable.
- Cards stack without horizontal clipping.
- Chart and table remain usable through their intended responsive behavior.

- [ ] **Step 6: Fix and reverify any visual defect**

For each defect, change the smallest responsible component, then rerun:

```bash
pnpm test && pnpm lint && pnpm typecheck && pnpm build
```

Expected: all commands exit 0 and both viewport checks pass.

- [ ] **Step 7: Record the verified state**

Run:

```bash
git status --short
git log --oneline --decorate -5
```

If verification required code changes, commit them with:

```bash
git add <verified-files>
git commit -m "fix: polish dashboard foundation"
```

Expected: no uncommitted application changes remain.

### Task 6: Coordinate the GitHub Task

**Files:**
- No local files.

- [ ] **Step 1: Send the verified architecture and README facts**

Send the GitHub task a concise handoff containing:

```text
Frontend foundation is verified: root Next.js App Router application, pnpm, TypeScript, Tailwind, shadcn dashboard-01, TweakCN cyberpunk theme, and dark-only UI. Dashboard data is explicitly temporary. Haystack + embedded Qdrant remains the recommended backend direction but is not implemented yet. Base README claims only on committed, verified behavior.
```

Expected: the GitHub task can prepare open-source packaging without inventing backend capabilities.
