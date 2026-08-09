# Talent Lens

<p align="center">
  <strong>An evidence-first answer engine for HR and talent teams.</strong><br />
  Ask workforce questions, inspect the supporting evidence, and keep sensitive knowledge under organizational control.
</p>

<p align="center">
  <a href="https://github.com/harshith-vaddiparthy/talent-lens/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/harshith-vaddiparthy/talent-lens/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=next.js" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Ollama planned" src="https://img.shields.io/badge/Ollama-first--class%20provider-111111" />
  <a href="./LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-yellow.svg" /></a>
</p>

<p align="center">
  <a href="https://drive.google.com/drive/folders/1bKYjVwvisEzT22MwVh2js4FcCYkaAg0P">
    <img alt="Open the Talent Lens learner resources" src="https://img.shields.io/badge/Open-Learner%20Resources-ff00a8?style=for-the-badge&logo=googledrive&logoColor=white" />
  </a>
</p>

> [!IMPORTANT]
> Talent Lens is currently a frontend foundation. The dashboard uses clearly labelled demonstration data and is not connected to employee records. The prompt-first chat, document RAG pipeline, authentication, access controls, and production integrations described below are the next product stages.

![Talent Lens dashboard showing the dark cyberpunk interface and demonstration data](./docs/assets/talent-lens-dashboard.png)

## Why Talent Lens

HR teams often have the answers they need spread across policies, reports, talent documents, HRIS exports, and analytics tools. Traditional enterprise search returns documents; generic chat tools can return unsupported answers. Talent Lens is being designed around a stricter contract:

1. Ask a natural-language workforce question.
2. Retrieve only information the user is allowed to access.
3. Generate an answer grounded in the retrieved evidence.
4. Show citations and source passages alongside the answer.
5. Make uncertainty and missing evidence visible.

The goal is not to replace HR judgment. It is to reduce search time while making the answer easier to verify.

## Current checkpoint

| Area | Status | What exists today |
| --- | --- | --- |
| Application shell | Implemented | Responsive shadcn/ui sidebar and dashboard layout |
| Visual system | Implemented | Dark-only TweakCN cyberpunk theme with Talent Lens branding |
| Dashboard route | Implemented | `/` redirects to `/dashboard` |
| Demo transparency | Implemented | In-product notice states that metrics are demonstration data |
| Quality gates | Implemented | Contract tests, linting, type-checking, production build, and CI |
| Prompt-first chat | Designed next | PDF attachment, question composer, answer stream, and evidence rail |
| Workspace library | Designed next | Access-aware document and indexing-status interface |
| RAG pipeline | Planned | Haystack orchestration with embedded Qdrant retrieval |
| Model providers | Planned | Ollama as a first-class local provider; OpenAI for the hosted demo path |
| Enterprise controls | Planned | Authentication, tenant isolation, RBAC, audit trails, and retention policy |

## Product direction

The target experience is a prompt-first workspace similar to a research assistant: users land in chat, attach approved documents, and receive answers with numbered citations. Analytics and the workspace library remain secondary destinations.

```mermaid
flowchart LR
  User["HR or talent user"] --> UI["Talent Lens web app<br/>implemented foundation"]
  UI -. "planned request" .-> API["Access-aware application API"]
  API -.-> Haystack["Haystack RAG pipeline"]
  Haystack -.-> Qdrant["Embedded Qdrant"]
  Haystack -.-> Ollama["Ollama<br/>local and private"]
  Haystack -.-> OpenAI["OpenAI<br/>demo provider"]
  Qdrant -.-> Sources["Policies, reports, and approved documents"]
  Haystack -. "answer plus citations" .-> UI
```

Dashed connections represent planned backend work, not functionality claimed by the current frontend.

### Provider philosophy

- **Ollama is first-class.** The local/self-hosted path should support development and privacy-sensitive deployments without requiring a hosted model provider.
- **OpenAI supports the demo path.** It offers a convenient hosted option, but the product architecture must not hard-wire core RAG behavior to one vendor.
- **Retrieval stays provider-neutral.** Indexing, access filtering, citation construction, and evaluation belong outside the model adapter.

## Learner resources

The companion library contains the complete workshop guide, prompt library, product blueprint, RAG stack decisions, safe GitHub publishing guidance, Codex personalization prompt, and Cody Shah's credited Knowledge Graph Engineering Brief.

**[Open the Talent Lens learner resource library in Google Drive →](https://drive.google.com/drive/folders/1bKYjVwvisEzT22MwVh2js4FcCYkaAg0P)**

The folder is shared as **anyone with the link can view**. It does not grant anonymous commenting or editing.

## Technology

| Layer | Choice |
| --- | --- |
| Web application | Next.js 16 with the App Router |
| Language | TypeScript 5 |
| UI | React 19, shadcn/ui, Base UI, Tailwind CSS 4 |
| Data display | TanStack Table and Recharts |
| Theme | Dark-only TweakCN cyberpunk preset |
| Package manager | pnpm 10.15.0 |
| Supported runtime | Node.js 22 LTS (`>=22 <25`) |
| Planned RAG | Haystack with embedded Qdrant |
| Planned model adapters | Ollama and OpenAI |

## Run locally

### Prerequisites

- Node.js 22 LTS
- pnpm 10.15.0

```bash
git clone https://github.com/harshith-vaddiparthy/talent-lens.git
cd talent-lens
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to the current dashboard.

No API key is required for the frontend checkpoint. Do not add real employee information: every current table and metric is demonstration content.

## Quality checks

Run the same checks enforced by CI:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

| Command | Purpose |
| --- | --- |
| `pnpm test` | Verifies the frontend product contract |
| `pnpm lint` | Checks code quality and Next.js conventions |
| `pnpm typecheck` | Runs TypeScript without emitting files |
| `pnpm build` | Produces the optimized production application |

## Repository map

```text
app/
  dashboard/           Current demonstration dashboard
components/
  ui/                  Reusable shadcn/ui primitives
  *.tsx                Dashboard and navigation components
docs/
  assets/              README and project visuals
  superpowers/         Approved design and implementation plan
hooks/                 Shared React hooks
lib/                   Shared utilities
tests/                 Frontend contract tests
.github/                CI and collaboration templates
```

Start with the [frontend foundation design](./docs/superpowers/specs/2026-08-09-frontend-foundation-design.md) and its [implementation plan](./docs/superpowers/plans/2026-08-09-frontend-foundation.md) for the completed checkpoint. The approved [prompt-first PDF chat design](./docs/superpowers/specs/2026-08-09-prompt-first-pdf-chat-design.md) defines the next vertical slice, including Ollama, OpenAI, embedded Qdrant, citations, and the Workspace Library preview.

## Security and privacy principles

Talent Lens is intended for sensitive workforce contexts. Before real organizational data is connected, the project will need authentication, tenant isolation, role-based retrieval filters, audit logging, deletion and retention controls, prompt-injection defenses, and evaluation against unsupported claims.

- Never commit API keys, OAuth credentials, employee records, or proprietary documents.
- Use synthetic or explicitly approved data in examples and bug reports.
- Treat model output as a draft until its citations have been checked.
- Report vulnerabilities privately through the process in [SECURITY.md](./SECURITY.md).

## Contributing

Contributions are welcome, especially around evidence-grounded UX, retrieval quality, Ollama support, privacy controls, evaluation, and accessible enterprise interfaces.

Read [CONTRIBUTING.md](./CONTRIBUTING.md), follow the [Code of Conduct](./CODE_OF_CONDUCT.md), and open an issue before beginning a large architectural change.

## License

Talent Lens is available under the [MIT License](./LICENSE). Learners, teams, and companies may use, copy, modify, publish, distribute, sublicense, sell, and build commercial or non-commercial products from the code. The copyright and MIT permission notice must remain with copies or substantial portions of the software, and the software is provided without warranty.
