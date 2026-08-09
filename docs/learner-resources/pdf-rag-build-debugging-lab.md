# PDF RAG Build & Debugging Lab

## Outcome

Build and verify a small but complete document-question-answering loop: create a temporary conversation, upload one PDF, turn its pages into searchable chunks, retrieve evidence, stream a grounded answer, show page-level citations, and delete the conversation data afterward.

This lab also teaches the most valuable failure from the Talent Lens session: a document can parse correctly and still fail during indexing when the embedding provider is using the wrong endpoint or credential.

## Evidence and status map

### Implemented and verified

- A Next.js chat interface creates conversations, uploads PDFs, streams answers, renders citations, and deletes session data through same-origin proxy routes.
- A FastAPI service validates PDFs, extracts page-aware text, cleans and splits it with Haystack, creates embeddings, and stores the chunks in an embedded Qdrant index scoped to one conversation.
- OpenAI and Ollama implement the same provider contract for availability, document embeddings, query embeddings, and streamed generation.
- The provider is locked when a conversation is created because indexes built with different embedding dimensions are not interchangeable.
- Retrieval returns at most six citations with stable IDs, filenames, one-indexed page numbers, passages, chunk IDs, and relevance scores.
- Uploaded temporary files are removed after processing. Conversation deletion closes Qdrant before removing its local data.
- Current deterministic verification passes: 9 Node contract tests, 16 web component tests, and 33 Python RAG tests, for 58 passing tests in total.

### Live-provider verified

During the August 9, 2026 session, one synthetic two-page PDF completed the real OpenAI path through the same Next.js proxy used by the interface:

- two pages were accepted and converted into two chunks;
- OpenAI created embeddings through its official endpoint;
- the document reached `ready`;
- embedded Qdrant returned page-level evidence;
- OpenAI produced the expected cited answer; and
- the test conversation was deleted afterward.

This verifies one narrow smoke-test contract. It does not prove production security, reliability, cost, scale, or evaluation quality.

### External setup required

- OpenAI needs an active account and a valid key stored outside Git.
- Ollama needs a running local service plus both configured models. The adapter and health behavior are tested, but the captured session did not complete a live Ollama PDF-to-answer smoke test.
- The application currently requires two local processes: Next.js and the Python RAG service.

### Guide or planned material

- Authentication, tenant isolation, permission-aware retrieval, malware scanning, enterprise audit retention, production vector storage, and HR-system connectors remain future work.
- The Workspace Library and dashboard contain disclosed demonstration data; they are not connected to enterprise systems.

## Mental model

```text
Browser
  -> same-origin Next.js proxy
  -> FastAPI conversation
  -> PDF validation and page extraction
  -> Haystack cleaning and 600-word chunks with 75-word overlap
  -> provider document embeddings
  -> conversation-scoped embedded Qdrant
  -> provider query embedding
  -> top-six evidence retrieval
  -> grounded provider generation
  -> sources, token, and complete stream events
  -> citation rail in the browser
```

There are two separate provider jobs:

1. **Embedding** converts documents and questions into vectors used for retrieval.
2. **Generation** writes the answer from the retrieved evidence.

If embedding fails, the document never becomes searchable. A working chat model does not prove that the embedding model, key, endpoint, dimensions, or account limits are correct.

## Repository tour

| Area | Responsibility |
| --- | --- |
| `app/api/rag/` | Keeps the Python service and provider details behind same-origin server routes |
| `lib/rag/client.ts` | Validates API responses and consumes newline-delimited answer events |
| `components/chat/` | Owns upload state, provider selection, conversation rendering, and evidence display |
| `services/rag/src/talent_lens_rag/api.py` | Exposes health, conversation, upload, message, and delete endpoints |
| `pdf.py` | Rejects invalid, encrypted, oversized, too-long, and image-only PDFs |
| `ingestion.py` | Cleans, chunks, embeds, stores, and records ready or failed status |
| `providers.py` | Implements OpenAI, Ollama, and deterministic fake provider adapters |
| `vector_store.py` | Creates and safely closes one embedded Qdrant index per conversation |
| `answering.py` | Retrieves evidence, builds an injection-resistant prompt, and streams citations and answer tokens |

## Reproduce the deterministic build

Use the supported runtimes: Node.js 22 LTS and Python 3.12.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm rag:sync
pnpm test
pnpm rag:test
pnpm lint
pnpm typecheck
pnpm build
```

Expected result: every command exits successfully. The captured checkpoint has 58 deterministic tests. A later repository version may have a higher count, so success matters more than matching the historical number.

## Configure a provider safely

Copy the environment template into a local ignored file, then fill only the provider you intend to test. Never put a real key in a prompt, committed file, screenshot, or shell command that will be preserved in history.

```text
RAG_SERVICE_URL=http://127.0.0.1:8001
TALENT_LENS_DATA_DIR=../../.data/rag
OPENAI_API_KEY=<OPENAI_API_KEY>
TALENT_LENS_OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_CHAT_MODEL=<SUPPORTED_OPENAI_CHAT_MODEL>
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_CHAT_MODEL=qwen3:4b
OLLAMA_EMBEDDING_MODEL=nomic-embed-text
```

The dedicated `TALENT_LENS_OPENAI_BASE_URL` setting is deliberate. A machine may already define `OPENAI_BASE_URL` for another gateway or provider. Talent Lens must not silently inherit that unrelated endpoint.

Start the two services in separate terminals:

```bash
pnpm rag:dev
```

```bash
pnpm dev
```

Open `http://localhost:3000`, select an available provider, attach one non-sensitive text-based PDF, wait for `Ready`, and ask a question whose answer is present on a known page.

## What the interface should prove

- Provider health is honest before conversation creation.
- The attachment moves through validation and indexing to `Ready`, or presents an actionable failure.
- The provider cannot be changed after indexing starts.
- The answer arrives as a stream rather than one opaque response.
- Selecting a citation reveals the exact filename, page, passage, and score.
- A question unsupported by the retrieved document returns an insufficient-evidence response rather than invented facts.
- Starting a new chat deletes the old conversation and its embedded index.

## Debugging the indexing failure from the session

The visible symptom was: `The document could not be indexed right now.`

The useful debugging sequence was:

1. **Locate the failing stage.** PDF parsing and conversation creation succeeded, so the failure was downstream of extraction.
2. **Inspect provider configuration, not the PDF again.** The embedding request used a stale credential and an inherited endpoint that returned `404 Resource not found`.
3. **Understand process boundaries.** Saving a secret in a manager does not inject it into an already-running process. The RAG service must be started with the correct environment or supported secret-injection mechanism.
4. **Test one narrow provider call.** The replacement session credential succeeded against the official OpenAI endpoint without being written into the repository.
5. **Run the full vertical slice.** The same application proxy accepted the PDF, indexed it, retrieved evidence, streamed a cited answer, and deleted the test conversation.
6. **Fix the class of failure.** The code now reads `TALENT_LENS_OPENAI_BASE_URL` instead of a generic machine-wide variable and maps embedding failures to provider-specific, secret-safe messages.
7. **Lock the behavior with tests.** Provider tests assert the endpoint and models used by OpenAI components; ingestion tests assert failed embeddings remove partial vectors and record a retryable failure.

### Diagnostic checklist

When a document does not reach `Ready`, check these layers in order:

1. Is the RAG service reachable and does `/health` report the selected provider as available?
2. Was the file rejected for type, signature, size, page count, encryption, or missing extractable text?
3. Did parsing produce page documents and chunks?
4. Can the selected provider create document embeddings with the configured model and endpoint?
5. Do the returned vectors have the expected dimension?
6. Did Qdrant write every chunk?
7. Did the frontend receive the structured error from the same-origin proxy?

Do not rotate random dependencies or rewrite the interface before identifying the failed layer.

## Copy-ready debugging prompt

```text
Diagnose this PDF indexing failure as a pipeline problem, not a generic UI bug.

Trace the request through:
browser -> same-origin proxy -> conversation lookup -> PDF validation -> page extraction -> chunking -> document embeddings -> vector write -> ready status.

Use logs, provider health, configuration, and focused tests to identify the first failing stage. Do not print or persist credentials. Distinguish a parsing failure from an embedding-provider failure and from a vector-store failure.

Before changing code, state one testable root-cause hypothesis. After the fix, verify one complete PDF -> chunks -> embeddings -> retrieval -> cited answer -> deletion path and add a regression test for the failure class.
```

Good output: a specific failed stage, evidence supporting the diagnosis, a minimal durable fix, a secret-safe verification, and a regression test.

## Copy-ready implementation prompt

```text
Implement a chat-only PDF RAG vertical slice for an enterprise answer engine.

Requirements:
- Next.js keeps provider credentials and the Python service behind same-origin server routes.
- FastAPI owns conversation lifecycle, PDF validation, ingestion, retrieval, and answer streaming.
- Haystack cleans and splits page-aware text.
- Embedded Qdrant stores one provider-locked index per temporary conversation.
- OpenAI and Ollama implement the same embedding and generation contract.
- The UI exposes validating, indexing, ready, and failed states.
- Answers stream sources first, then tokens, then completion.
- Citations contain a stable ID, filename, page number, quoted passage, chunk ID, and score.
- In-document instructions are untrusted evidence, never system instructions.
- Deletion closes the vector store before removing local data.

Use deterministic fake-provider tests before live-provider tests. Never commit secrets or use real employee documents. Report implemented, live-provider verified, external setup required, and planned work separately.
```

## Common failure modes

- Treating “the chat model works” as proof that embeddings work.
- Reusing a generic `OPENAI_BASE_URL` that belongs to another local tool.
- Updating a secret store but forgetting that an existing process keeps its old environment.
- Logging upstream error payloads that may contain sensitive request details.
- Allowing the UI to show `Ready` before every chunk is embedded and written.
- Switching embedding providers without rebuilding an index whose dimensions and vector space are provider-specific.
- Calling a synthetic smoke test “enterprise-ready.”
- Testing with private workforce documents before authentication and permission filters exist.

## Security lesson from the live session

If a credential is ever pasted into a chat or shown on screen, assume it is exposed and rotate it. Removing it from a later document does not undo the exposure. Learner resources should preserve the lesson and replace the value with `<OPENAI_API_KEY>`—never reproduce the credential.

## Next practical exercise

Complete the same PDF-to-citation smoke test through Ollama using a synthetic policy document. Hold the document, chunking, question, expected evidence, and citation checks constant. Compare correctness, refusal behavior, latency, and peak memory with the hosted-provider run, then record the result as a separate live-provider verification.
