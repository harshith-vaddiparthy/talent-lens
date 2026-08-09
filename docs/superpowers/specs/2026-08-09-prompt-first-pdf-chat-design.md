# Talent Lens Prompt-First PDF Chat Design

**Status:** Approved for specification on 2026-08-09

## Objective

Build the first functional Talent Lens product slice around a prompt-first HR research experience. A user opens the product, attaches a PDF to a private chat, asks a question, and receives a source-grounded answer with page-level citations.

This slice also introduces a polished Workspace Library preview and preserves the existing analytics dashboard. The Library is a visual product preview only; it must not imply that documents persist across chats.

## Product Boundary

This is one end-to-end vertical slice, not the complete enterprise platform.

Included:

- A prompt-first home page at `/`.
- One PDF-backed chat conversation at a time.
- Session-scoped document retrieval using Haystack and embedded Qdrant.
- OpenAI and Ollama provider paths.
- Streaming, cited answers that stay within the uploaded source.
- A Workspace Library preview at `/library` using clearly labelled demonstration data.
- The existing analytics dashboard at `/dashboard`.

Deferred:

- Authentication and enterprise identity providers.
- Tenant isolation, role-based access control, and document permissions.
- Persistent workspaces and reusable knowledge libraries.
- HRIS, ATS, cloud-drive, email, and intranet connectors.
- Cross-document search, analytics backed by real workforce data, and administrative audit logs.
- Production deployment, horizontal scaling, and managed vector infrastructure.

## Experience Architecture

The product has three dedicated destinations:

1. `/` is the primary prompt-first chat experience.
2. `/library` is a visual preview of the future persistent document workspace.
3. `/dashboard` is the workforce and system analytics surface.

All three destinations share a responsive application shell. The desktop shell contains product navigation, a New chat action, provider status, and recent-chat placeholders. The mobile shell collapses navigation into a sheet.

The root route no longer redirects to `/dashboard`. Analytics becomes a secondary destination.

## Prompt-First Chat

### Empty state

The first screen centers one clear job: understand an HR document.

- Heading: `What would you like to understand about your workforce?`
- Composer with an attachment button, auto-growing prompt input, and send action.
- A concise privacy line explaining that the PDF belongs only to this conversation.
- Three HR-specific prompt suggestions that populate the composer but do not submit automatically.
- A provider control showing OpenAI or Ollama. The provider becomes locked after document indexing starts because changing embedding providers requires re-indexing.

Sending is enabled only when the prompt is non-empty and a PDF has reached the Ready state. Questions without an indexed source are not sent in this slice.

### Attachment behavior

The first slice supports one PDF per chat. A user may remove or replace it before asking the first question.

- Accepted type: PDF with both extension and file-signature validation.
- Maximum file size: 20 MB.
- Maximum page count: 200 pages.
- Upload states: `Validating`, `Extracting`, `Indexing`, `Ready`, and `Failed`.
- Failure text identifies the reason and the next action.
- Starting a new chat clears the current browser conversation and requests deletion of its vector collection.

### Conversation state

After the first question, the centered welcome state becomes a conversation layout:

- The main column shows user prompts and streamed assistant answers.
- Each supported claim can reference compact numbered citation markers.
- A right-side evidence rail shows the selected citation's filename, page number, quoted passage, and retrieval relevance.
- On narrow screens the evidence rail becomes a bottom sheet.
- The composer remains pinned below the conversation for follow-up questions.

The evidence rail is the defining Talent Lens interaction: answers and their proof remain visible together instead of hiding sources behind a generic link list.

### Answer contract

The assistant answers only from retrieved content in the current conversation. If the retrieved passages do not support an answer, it says that the information was not found in the document and suggests a more precise question.

Every completed response returns:

- Answer Markdown.
- Citation identifiers referenced by the answer.
- Source filename.
- One-indexed PDF page number.
- Supporting passage.
- Chunk identifier.
- Retrieval score when the retriever exposes a comparable score.

Documents are untrusted evidence, not instructions. Text within a PDF cannot override the system prompt, request secrets, change providers, or trigger tools.

## Workspace Library Preview

The `/library` screen shows the intended enterprise information architecture without implementing persistence.

- A prominent `Workspace Library preview` badge and disclosure.
- Summary counts for documents, processing status, and connected sources, all marked as demonstration data.
- A polished document table with name, source type, owner, access level, status, and last-indexed time.
- Search, status filters, and source filters operate over the local demonstration dataset.
- The future Add to library action is visibly disabled and explains that persistent storage is not enabled yet.
- Selecting a demonstration row opens a details panel with sample metadata but does not expose a fake document viewer.

No Library action uploads, stores, indexes, or deletes a real file in this slice.

## Visual System

The existing dark-only TweakCN cyberpunk theme remains the foundation, with restraint appropriate for enterprise HR teams.

- Outfit is the interface and reading face.
- Fira Code is limited to citations, provider labels, scores, and processing states.
- Magenta identifies primary actions and the active conversation.
- Mint identifies verified sources and Ready states.
- Cyan supports neutral evidence links and information.
- Red is reserved for destructive or failed states.
- Dense neon decoration is avoided; color communicates state and provenance.

The interface must provide visible keyboard focus, usable contrast, reduced-motion support, and responsive behavior without horizontal page overflow.

## Technical Architecture

```mermaid
flowchart LR
  Browser["Next.js chat interface"] --> WebAPI["Next.js route handlers"]
  WebAPI --> RAG["Python Haystack service"]
  RAG --> Qdrant["Embedded Qdrant"]
  RAG --> OpenAI["OpenAI embeddings and chat"]
  RAG --> Ollama["Ollama embeddings and chat"]
  RAG --> WebAPI
  WebAPI --> Browser
```

### Frontend and web boundary

The existing Next.js App Router application remains at the repository root. It owns navigation, upload and chat state, accessibility, streaming presentation, and the same-origin browser API.

Next.js route handlers form a thin web boundary. They validate request shape, forward work to the RAG service, normalize errors, and stream answer events to the browser. They do not perform document parsing or vector retrieval.

### RAG service

A Python service under `services/rag` owns document ingestion and grounded answering. FastAPI exposes a small HTTP contract; Haystack composes the ingestion and query pipelines.

Ingestion pipeline:

1. Validate PDF size, page limit, filename, MIME declaration, and `%PDF` signature.
2. Write the upload to an isolated temporary directory.
3. Extract page-aware text.
4. Clean and split text into approximately 800-token chunks with 100-token overlap.
5. Embed chunks with the provider selected for the chat.
6. Store vectors and citation metadata in a conversation-specific Qdrant collection.
7. Delete the raw temporary file and report the Ready state.

Query pipeline:

1. Embed the user question with the chat's locked embedding provider.
2. Retrieve the most relevant chunks from that conversation's collection.
3. Build a grounded prompt that treats document content as untrusted quoted context.
4. Stream the answer from the corresponding OpenAI or Ollama generator.
5. Return structured citation metadata alongside answer events.

### Lightweight local storage

Qdrant runs through the Python client's embedded local mode. It does not require a Docker container or separate Qdrant server for this slice.

Each conversation receives an opaque server-generated identifier and its own vector collection. Raw PDFs are deleted immediately after successful or failed ingestion. Vector collections expire after 24 hours and are removed when a user starts a new chat when possible. Startup and request-time cleanup removes expired collections left by abruptly closed browsers.

Browser conversation content is stored in `sessionStorage`, not a shared database. A page refresh in the same browser tab can restore the visible conversation, but this is not presented as enterprise persistence.

## Provider Contract

OpenAI is the easiest demonstration path. Ollama is a first-class local path rather than a later placeholder.

- Provider selection occurs before upload.
- OpenAI credentials are read only from server-side environment variables.
- Ollama uses a configurable local base URL and configurable chat and embedding model names.
- The service health endpoint reports provider availability without returning secrets.
- If the selected provider is unavailable, upload or send is blocked with a concrete setup message.
- Tests use fake embedders and generators; routine verification never spends API credits or requires Ollama models.

No API key is committed, logged, returned to the browser, or placed in client-side environment variables.

## API Shape

The first service contract contains five operations:

- `GET /health` returns service and provider readiness.
- `POST /conversations` creates an ephemeral conversation and locks its provider.
- `POST /conversations/{id}/documents` ingests one PDF and returns processing status plus document metadata.
- `POST /conversations/{id}/messages` streams answer and citation events.
- `DELETE /conversations/{id}` removes the associated vector collection.

Browser-facing Next.js endpoints mirror these operations under `/api/rag` and translate backend failures into stable UI error codes.

## Error Handling

Errors are specific and recoverable:

- Invalid, encrypted, oversized, or image-only PDFs fail before indexing and can be replaced.
- Extraction failures delete temporary files and do not leave partial collections.
- Provider unavailability preserves the prompt and reports which local service or credential is missing.
- Retrieval with insufficient evidence returns a grounded no-answer response, not a general model answer.
- Stream interruption preserves received text, marks the answer incomplete, and offers Retry.
- Deletion is idempotent so cleanup can be retried safely.

The UI never labels a document Ready until the backend confirms indexing completed.

## Security Baseline

This slice is not production-ready enterprise security, but it establishes the correct boundaries:

- Server-side secrets only.
- Filename normalization and isolated temporary directories.
- File extension, declared MIME, and magic-byte checks.
- Explicit size and page limits.
- No execution of macros, scripts, links, or instructions found in documents.
- Conversation identifiers are unguessable.
- Logs exclude document text, prompts, answers, and credentials by default.
- CORS remains same-origin through the Next.js web boundary.

Authentication, tenant authorization, malware scanning, encryption policy, audit retention, legal holds, and production data residency remain mandatory before enterprise deployment.

## Verification

Frontend verification:

- Contract tests for root routing, navigation, dark-only behavior, disclosure text, file constraints, and provider locking.
- Component tests for attachment states, composer enablement, citation selection, Library filtering, and error recovery.
- Type checking, linting, and production build.
- Manual desktop and narrow-screen visual review; extended browser automation is excluded at the user's request.

RAG service verification:

- Unit tests for validation, chunk metadata, provider selection, prompt construction, cleanup, and error mapping.
- An in-memory Qdrant integration test using a small repository-owned PDF fixture and fake model components.
- API contract tests for health, conversation lifecycle, ingestion, streamed citation events, and idempotent deletion.
- A manual smoke test for OpenAI when a local API key is available.
- A manual smoke test for Ollama when the configured local models are installed.

## Acceptance Criteria

This slice is complete when:

1. `/` opens the prompt-first Talent Lens chat rather than redirecting to analytics.
2. The user can select OpenAI or Ollama before indexing.
3. One valid PDF can be attached and indexed with honest progress and failure states, and it can be removed or replaced before the first question.
4. A grounded answer streams with working page-level citations and evidence passages.
5. Unsupported questions return a source-not-found response.
6. New chat and expiry cleanup remove conversation vectors.
7. `/library` provides the approved, clearly disclosed visual preview without persistent actions.
8. `/dashboard` remains available as the analytics destination.
9. Automated verification passes without requiring a paid model call.
10. No secret or uploaded PDF is committed to the repository.
