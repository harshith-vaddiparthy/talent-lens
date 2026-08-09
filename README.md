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
> Talent Lens is under active development. The prompt-first chat, temporary PDF ingestion, embedded Qdrant retrieval, streamed model answers, and page-level citations now work as a local vertical slice. Authentication, access controls, production storage, enterprise connectors, and real workforce analytics are not implemented. Dashboard and Library records remain clearly labelled demonstration data.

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
| Prompt-first chat | Implemented interface | `/` opens the HR document question and attachment experience |
| Workspace library | Implemented preview | `/library` provides a disclosed, non-persistent demonstration workspace |
| Dashboard route | Implemented | `/dashboard` remains the analytics destination |
| Demo transparency | Implemented | In-product notice states that metrics are demonstration data |
| Quality gates | Implemented | Contract tests, linting, type-checking, production build, and CI |
| Conversation lifecycle | Implemented service foundation | FastAPI creates provider-locked ephemeral conversations with expiry and cleanup |
| PDF RAG pipeline | Implemented local vertical slice | Page-aware validation, Haystack chunking, embedded Qdrant retrieval, streamed cited answers, and conversation cleanup |
| Model providers | Implemented adapters | OpenAI completed one live synthetic-PDF smoke test; Ollama is first-class in code and deterministic tests but still needs a live local smoke test |
| Enterprise integrations | Architecture documented | Connector, identity, policy, semantic, audit, and deletion contracts are specified but not implemented |
| Enterprise controls | Planned | Authentication, tenant isolation, RBAC/ABAC, audit trails, and retention policy |

## Product direction

The target experience is a prompt-first workspace similar to a research assistant: users land in chat, attach approved documents, and receive answers with numbered citations. Analytics and the workspace library remain secondary destinations.

```mermaid
flowchart LR
  User["HR or talent user"] --> UI["Next.js prompt-first chat"]
  UI --> Proxy["Same-origin RAG proxy"]
  Proxy --> API["FastAPI conversation service"]
  API --> Haystack["Haystack ingestion and retrieval"]
  Haystack --> Qdrant["Conversation-scoped embedded Qdrant"]
  Haystack --> Ollama["Ollama adapter<br/>live setup required"]
  Haystack --> OpenAI["OpenAI adapter<br/>smoke tested"]
  Sources["One temporary PDF"] --> Haystack
  Haystack --> Evidence["Answer stream plus page citations"]
  Evidence --> UI
  Enterprise["Identity, permissions, durable storage, connectors"] -. "planned" .-> API
```

The solid path is the implemented local vertical slice. The dashed enterprise edge remains planned.

### Provider philosophy

- **Ollama is first-class.** The local/self-hosted path should support development and privacy-sensitive deployments without requiring a hosted model provider.
- **OpenAI supports the demo path.** It offers a convenient hosted option, but the product architecture must not hard-wire core RAG behavior to one vendor.
- **Retrieval stays provider-neutral.** Indexing, access filtering, citation construction, and evaluation belong outside the model adapter.

## Learner resources

The companion library contains the complete workshop guide, prompt library, product blueprint, RAG stack decisions, safe GitHub publishing guidance, Codex personalization prompt, Cody Shah's credited Knowledge Graph Engineering Brief, the Enterprise Integration Blueprint, and credited community learner builds.

**[Open the Talent Lens learner resource library in Google Drive →](https://drive.google.com/drive/folders/1bKYjVwvisEzT22MwVh2js4FcCYkaAg0P)**

**[Read the Enterprise Integration Blueprint in Google Docs →](https://docs.google.com/document/d/13elfVcny04st-bdww7UKnkNnRSBeZyaIqrwrhRw6rzI/edit?usp=drivesdk)**

**[Work through the PDF RAG Build & Debugging Lab →](https://docs.google.com/document/d/1-Uf5MBZnj7UXrvUZHK4R0gq7cAPbJFPi3AmJBDk2xc0/edit?usp=drivesdk)** — the implemented PDF-to-citation path, the real indexing failure, its durable fix, verification commands, and sanitized copy-ready prompts.

### Community learner build

**[Explore the Talent Atlas Build Library →](https://outskill-learner-resources.vercel.app/)** — created by learner **Syed Hasan** as his own product and implementation path, using Instructor Harshith's Talent Lens materials as an attributed reference.

**[Read the complete Syed Hasan Build Library guide →](https://docs.google.com/document/d/1TjkFcZqOmPdxdmiInQ2NxtnO9cF_lBTPZpay-yJxIIw/edit?usp=drivesdk)**

The companion guide maps the site's product blueprint, RAG architecture, six-stage build sequence, 14-prompt vault, eight sanitized resource mirrors, ownership boundaries, and safe reuse guidance. Talent Atlas is a learner adaptation, not the official Talent Lens codebase.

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
| RAG service | Python 3.12, FastAPI 0.141, Haystack 3.0 |
| Vector index | Conversation-scoped embedded Qdrant |
| Model adapters | Ollama and OpenAI behind one provider contract |

## Run locally

### Prerequisites

- Node.js 22 LTS
- pnpm 10.15.0
- Python 3.12 and `uv` for the RAG service

```bash
git clone https://github.com/harshith-vaddiparthy/talent-lens.git
cd talent-lens
corepack enable
pnpm install --frozen-lockfile
pnpm rag:sync
pnpm dev
```

Start the RAG service in a second terminal:

```bash
pnpm rag:dev
```

Open [http://localhost:3000](http://localhost:3000) for the prompt-first chat experience. The Workspace Library preview is at `/library`, and analytics remain at `/dashboard`.

The shell and deterministic tests do not need a live provider. Real chat requires either a valid OpenAI configuration or a running Ollama service with the configured chat and embedding models. Keep secrets in an ignored local environment or approved secret manager; never commit them. Do not add real employee information: every current table and metric is demonstration content.

## Quality checks

Run the same checks enforced by CI:

```bash
pnpm test
pnpm rag:test
pnpm lint
pnpm typecheck
pnpm build
```

| Command | Purpose |
| --- | --- |
| `pnpm test` | Verifies the frontend product contract |
| `pnpm rag:test` | Verifies PDF validation, ingestion, providers, Qdrant retrieval, citations, and API lifecycle |
| `pnpm lint` | Checks code quality and Next.js conventions |
| `pnpm typecheck` | Runs TypeScript without emitting files |
| `pnpm build` | Produces the optimized production application |

## Repository map

```text
app/
  api/rag/              Same-origin proxy to the Python RAG service
  dashboard/           Current demonstration dashboard
components/
  chat/                Prompt, upload, conversation, and evidence interface
  ui/                  Reusable shadcn/ui primitives
  *.tsx                Dashboard and navigation components
docs/
  assets/              README and project visuals
  integrations/        Governed enterprise integration architecture
  learner-resources/   Credited community learner-resource guides
  superpowers/         Approved design and implementation plan
hooks/                 Shared React hooks
lib/                   Shared utilities
services/rag/          FastAPI, Haystack, provider adapters, and embedded Qdrant
tests/                 Frontend contract tests
.github/                CI and collaboration templates
```

Start with the [frontend foundation design](./docs/superpowers/specs/2026-08-09-frontend-foundation-design.md), then read the implemented [prompt-first PDF chat design](./docs/superpowers/specs/2026-08-09-prompt-first-pdf-chat-design.md) and [PDF RAG Build & Debugging Lab](./docs/learner-resources/pdf-rag-build-debugging-lab.md). Together they explain the product contract, OpenAI/Ollama boundary, embedded Qdrant lifecycle, citations, and the Workspace Library preview.

For the future governed data platform, read the **[Enterprise Integration Blueprint](./docs/integrations/enterprise-integration-blueprint.md)**. It explains how Talent Lens should connect HRIS/HCM and ATS platforms, SAP, databases, warehouses, document stores, identity providers, collaboration tools, model providers, secret managers, and observability systems without bypassing enterprise permissions.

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
