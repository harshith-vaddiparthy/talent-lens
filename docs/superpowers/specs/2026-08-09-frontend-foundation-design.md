# Talent Lens Frontend Foundation Design

**Status:** Approved for implementation on 2026-08-09

## Objective

Create the first locally runnable Talent Lens interface so the product direction can be evaluated visually before the HR-specific dashboard and RAG backend are designed in detail.

This checkpoint establishes the frontend foundation only. It does not claim that the displayed metrics are connected to enterprise data.

## Technical Foundation

- Create a Next.js application with TypeScript, Tailwind CSS, and the App Router at the repository root.
- Use `pnpm` as the package manager and commit its lockfile.
- Initialize shadcn/ui using its default New York component style.
- Add the official `dashboard-01` shadcn block.
- Add the TweakCN `cyberpunk` registry theme supplied by the user.
- Pin the supported development runtime to an active Node.js LTS release even if the first local verification is performed with the currently installed Node.js 25 runtime.

The repository root is preferable to an `apps/web` monorepo at this stage because Talent Lens currently contains one application. The structure can be promoted to a monorepo later if a separately deployable RAG service is introduced.

## Initial Experience

- `/` redirects to `/dashboard`.
- `/dashboard` renders the installed dashboard block.
- The interface uses Talent Lens branding.
- The document is permanently rendered in dark mode. There is no light-mode toggle or system-theme behavior.
- The cyberpunk theme supplies the first-pass colors and typography.
- The dashboard's sample chart and table data remain temporarily so layout, responsiveness, and theme behavior can be evaluated before HR-specific information architecture is approved.
- Temporary data must be visibly presented as a demonstration and must not be described as real workforce information.

## Component Boundaries

The installed block provides five initial UI areas:

1. **Application shell:** responsive sidebar and main content area.
2. **Navigation:** temporary dashboard navigation that will later become Talent Lens product navigation.
3. **Summary cards:** the eventual location for workforce and RAG-health indicators.
4. **Interactive chart:** the eventual location for evidence-backed workforce trends.
5. **Data table:** the eventual location for drill-down views with access-aware records.

For the first checkpoint, changes to the generated components are limited to branding, route behavior, dark-mode enforcement, and any compatibility fixes required for a clean build. Product-specific restructuring belongs to the subsequent wireframe design.

## Dark-Mode Contract

Dark mode is a product constraint, not a user preference:

- The root HTML element has the `dark` class.
- No theme provider or toggle is added.
- Only the dark cyberpunk variables are treated as the supported visual contract.
- Light variables supplied by the third-party registry may remain in the generated stylesheet, but no application path can activate them.

## Failure Handling

- If the registry command cannot run in an empty repository, initialize the compatible Next.js and shadcn prerequisites, then rerun the exact registry additions.
- If a registry addition would overwrite a project file, inspect the proposed diff and preserve the approved constraints.
- If Node.js 25 exposes compatibility problems, run the project with the pinned LTS version rather than weakening dependency constraints.
- Never add API keys or secrets during this frontend checkpoint.

## Verification

Implementation is accepted only when all of the following pass:

1. Dependency installation completes with a committed lockfile.
2. Type checking and linting pass.
3. A production build completes.
4. The local development server starts without runtime errors.
5. `/` leads to `/dashboard`.
6. The rendered dashboard shows Talent Lens branding.
7. The rendered dashboard uses the cyberpunk theme and cannot switch to light mode.
8. Desktop and narrow viewport screenshots show no blocking overflow, overlap, or unreadable content.
9. The browser console has no application errors on the dashboard.

## Explicitly Deferred

- HR-specific dashboard information architecture and finalized metrics
- Chat and cited-answer interface
- Authentication, tenant isolation, and role-based access control
- Real HRIS, ATS, document, or analytics data
- Haystack, embedded Qdrant, OpenAI, and Ollama integration
- Production deployment

Those items will be designed next, using this runnable interface as the visual baseline.
