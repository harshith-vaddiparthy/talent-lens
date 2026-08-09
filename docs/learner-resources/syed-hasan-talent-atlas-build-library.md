# Syed Hasan — Talent Atlas Build Library Guide

> **Creator credit:** The Talent Atlas Build Library was created by learner **Syed Hasan**. Talent Atlas is Syed’s separate learner product and implementation path. It uses Instructor Harshith’s Talent Lens session and learner resources as an explicitly attributed reference.

## Open the live library

**Talent Atlas Build Library:** https://outskill-learner-resources.vercel.app/

Verified live on 2026-08-09. The site returned successfully and its main navigation, prompt vault, resource mirrors, and source manifest were accessible.

## What this resource is

The Talent Atlas Build Library is a deployed learner resource system for building a chat-first, citation-backed enterprise HR answer engine. It translates the Talent Lens teaching session into Syed Hasan’s own product direction, called **Talent Atlas**.

It is valuable because it does not present a generic collection of bookmarks. It organizes the learning journey into:

- a narrow product blueprint;
- a six-stage RAG mental model;
- a sequenced implementation roadmap;
- a searchable vault of 14 reusable prompts;
- eight sanitized learner-resource mirrors;
- evidence-status labels that separate completed work from plans;
- enterprise integration and knowledge-graph extensions;
- visible attribution to the Talent Lens reference build and Cody Shah’s knowledge-graph brief.

The library’s defining statement is: **build answers people can trace**.

## Ownership and attribution

Keep these names and roles distinct when sharing or adapting the resource:

| Name | Role |
| --- | --- |
| Syed Hasan | Creator of the Talent Atlas Build Library and owner of the Talent Atlas learner product direction |
| Talent Atlas | Syed Hasan’s learner product and implementation path |
| Instructor Harshith | Instructor and creator of the Talent Lens reference session and learner resources used by the library |
| Talent Lens | Instructor Harshith’s evidence-first HR answer-engine reference build |
| Cody Shah | Creator credited for the Knowledge Graph Engineering Brief included in the learning path |

The Talent Atlas library is a learner adaptation. It is not the official Talent Lens application repository, and its implementation status should be evaluated independently.

## Current truth shown by the library

The site deliberately separates evidence states:

### Implemented and verified

- The learner resource system is built, tested, privacy-reviewed, and deployed.
- The associated source repositories are described as private and documentation-first.
- The deployed library provides sanitized educational mirrors rather than private source URLs.

### Live-provider verified

- Google Drive and Google Docs were used as source resources.
- The resource site is deployed on Vercel.

### External setup required

- OpenAI credentials and runtime integration
- Ollama installation and model selection
- Qdrant runtime configuration
- Enterprise identity, HRIS, ATS, storage, and observability systems

### Guide or planned material

- The Talent Atlas product application
- Its PDF RAG vertical slice
- Workforce analytics
- Enterprise data connectors
- The later knowledge-graph phase

This status language matters. A polished resource website proves that the learning system exists; it does not prove that the described RAG product is production-ready.

## Library navigation

The site has four primary sections:

1. **Blueprint** — the V1 product boundary and what stays deferred.
2. **Architecture** — the evidence-first RAG sequence and technology roles.
3. **Prompts** — 14 sanitized prompts organized by outcome and category.
4. **Resources** — eight learner-safe Markdown mirrors with provenance labels.

Direct section links:

- Blueprint: https://outskill-learner-resources.vercel.app/#blueprint
- Architecture: https://outskill-learner-resources.vercel.app/#architecture
- Prompt vault: https://outskill-learner-resources.vercel.app/#prompts
- Resource pack: https://outskill-learner-resources.vercel.app/#resources
- Source manifest: https://outskill-learner-resources.vercel.app/sources/manifest.json

## Product blueprint

Talent Atlas begins with a small, read-only product boundary:

```text
upload -> retrieve -> answer -> cite
```

The first slice keeps PDFs inside the current conversation so learners can inspect:

- extracted text;
- chunks and metadata;
- retrieved passages;
- answer citations;
- refusals when evidence is insufficient;
- follow-up questions within the same document context.

The library explicitly keeps these capabilities outside the first slice:

- autonomous writes to HRIS or ATS platforms;
- employee ranking or automated hiring decisions;
- persistent enterprise knowledge workspaces;
- unrestricted cross-tenant retrieval;
- decorative analytics without governed metrics;
- a knowledge graph before simpler retrieval is proven.

Its proposed product moat is not merely fluent responses. It is the ability to show source documents, selected passages, retrieval state, uncertainty, refusals, and the data behind any approved metric.

## RAG mental model

The architecture is presented as six inspectable stages.

### 1. Authorize

Choose a narrow corpus and enforce user and tenant access before retrieval. Authorization must happen before evidence reaches a model.

### 2. Ingest

Parse PDFs, preserve source identity, inspect extracted text, and attach versioned metadata.

### 3. Index

Chunk with context, create embeddings, and store evidence in a local Qdrant development index.

### 4. Retrieve

Filter, search, rerank, and preserve the exact passages selected for answer generation.

### 5. Answer

Use one provider contract for OpenAI and Ollama. Refuse when authorized evidence is insufficient.

### 6. Cite and evaluate

Map claims back to passages and measure retrieval quality, citation correctness, refusal behavior, latency, and conversation memory.

## Technology roles

| Layer | Resource-site recommendation | Meaning |
| --- | --- | --- |
| Orchestration | Haystack | A provisional pipeline candidate, not a guaranteed final choice |
| Retrieval | Qdrant | Start with a local experiment and preserve a server deployment path |
| Hosted model | OpenAI | Convenient demonstration provider |
| Local model | Ollama | First-class local adapter, not a decorative toggle |
| Experience inspiration | Scira | Interface inspiration rather than the RAG backend |

## Six-stage build sequence

### Phase 1 — Visual foundation

Create the dark, responsive Next.js interface and verify accessibility and real rendered states.

### Phase 2 — PDF RAG vertical slice

Implement one conversation and one document scope with observable parsing, retrieval, citations, and follow-up questions.

### Phase 3 — Provider comparison

Hold retrieval constant and compare OpenAI with Ollama on citations, refusals, latency, and memory.

### Phase 4 — Access and evaluation

Introduce at least two roles, answerable and refusal cases, prompt-injection tests, leakage checks, and documented metrics.

### Phase 5 — Read-only analytics

Add only defined and permission-checked metrics that support a real user decision.

### Phase 6 — Knowledge graph

Adopt a graph only if measured retrieval or impact-analysis value justifies the added complexity.

The sequence teaches an important product lesson: earn complexity through evidence rather than implementing every enterprise idea at once.

## Prompt vault

The site provides 14 prompts with stable IDs, purposes, categories, fidelity labels, and sanitized copy-ready text.

| ID | Prompt outcome | Category |
| --- | --- | --- |
| PRM-001 | Frame the learner-resource workflow | Session |
| PRM-002 | Correct ownership and create the skill | Session |
| PRM-003 | Run the generator and publish | Session |
| PRM-004 | Name an enterprise HR answer engine | Product |
| PRM-005 | Initialize a repository safely | Governance |
| PRM-006 | Discover the lightweight RAG architecture | Architecture |
| PRM-007 | Create the documentation and governance foundation | Governance |
| PRM-008 | Compare the open-source RAG stack | Architecture |
| PRM-009 | Design the chat and analytics experience | Experience |
| PRM-010 | Generate the learner resource pack | Session |
| PRM-011 | Bootstrap the dark dashboard | Implementation |
| PRM-012 | Build the chat-scoped PDF RAG MVP | Implementation |
| PRM-013 | Codex personalization master prompt | Personalization |
| PRM-014 | Design a governed enterprise integration layer | Architecture |

The vault can be searched and filtered by product, architecture, experience, implementation, governance, session, and personalization categories.

Learners should copy constraints and reasoning patterns—not credentials, personal paths, private repository identifiers, or unreviewed claims.

## Eight learner-resource mirrors

The live site exposes eight sanitized Markdown resources.

### 1. Talent Lens Complete Resource Guide

The teaching narrative, evidence boundary, learner path, safety guidance, and initial frontend checkpoint.

https://outskill-learner-resources.vercel.app/resources/complete-guide.md

### 2. Talent Lens Product Blueprint

The reference product boundary, component model, local and production profiles, security guardrails, and V1 acceptance criteria.

https://outskill-learner-resources.vercel.app/resources/product-blueprint.md

### 3. Prompt Library

Fourteen sanitized, stable, reusable prompts with provenance and fidelity labels.

https://outskill-learner-resources.vercel.app/resources/prompt-library.md

### 4. Enterprise Integration Blueprint

Future-state identity, connectors, HR semantics, governed structured queries, evidence, audit, revocation, deletion, and connector certification.

https://outskill-learner-resources.vercel.app/resources/enterprise-integration-blueprint.md

### 5. RAG Stack Decision Guide

A role-aware comparison of examples, orchestration frameworks, vector databases, complete applications, and cloud samples.

https://outskill-learner-resources.vercel.app/resources/rag-stack-guide.md

### 6. Knowledge Graph Engineering Brief

A later-phase, source-of-truth-safe graph approach. The site credits Cody Shah for the underlying brief.

https://outskill-learner-resources.vercel.app/resources/knowledge-graph-brief.md

### 7. Safe GitHub Publishing

Checks for visibility, staged content, licensing, documentation, secrets, and release readiness.

https://outskill-learner-resources.vercel.app/resources/safe-github-publishing.md

### 8. Codex Personalization Prompt

The master personalization prompt, usage notes, verification checklist, and common failure modes.

https://outskill-learner-resources.vercel.app/resources/codex-personalization-prompt.md

## Enterprise extension

The library separates document retrieval from structured workforce queries:

- Narrative documents use permission-aware RAG.
- Current workforce metrics use governed queries over approved semantic definitions.
- A model can propose a business intent.
- Deterministic services authenticate the user, enforce source permissions, approve the query plan, constrain execution, mask sensitive results, and record the audit trail.
- Revocation and deletion must propagate to indexes, caches, replicas, and retained evidence.

This is a future-state architecture, not a claim that Talent Atlas currently has live SAP, HRIS, ATS, database, or identity integrations.

## Knowledge graph extension

The knowledge-graph material describes a derived map of repositories, code, documentation, Git history, dependencies, ownership, and impact relationships.

The recommended guardrails are:

- preserve source systems as authoritative;
- label inferred edges separately from structural facts;
- implement incrementally rather than rebuilding everything;
- use a graph only after a simpler retrieval baseline proves the need;
- treat it as a later phase, not a prerequisite for the PDF RAG MVP.

## How learners should use the library

### Recommended path

1. Read the product blueprint and write down what is explicitly excluded from V1.
2. Study the six-stage RAG model until every stage can be explained in plain language.
3. Choose a non-sensitive policy PDF.
4. Define ten answerable questions and five refusal questions.
5. Record the exact passage and page expected for every answerable question.
6. Build the upload-to-citation loop with a fake provider first.
7. Compare OpenAI and Ollama using the same retrieved passages.
8. Add identity and permission tests before widening the document scope.
9. Treat analytics and a knowledge graph as later, evidence-driven phases.

### Verification checklist

- Can the learner distinguish Talent Atlas from Talent Lens?
- Are implementation claims supported by tests or live evidence?
- Do answer citations open the correct passage?
- Does the system refuse when evidence is missing?
- Are source permissions applied before retrieval?
- Are API keys and private paths absent from artifacts?
- Is Ollama a functioning provider boundary rather than a disabled control?
- Does deletion make the source unretrievable?
- Are planned enterprise features labelled as planned?

## Privacy and reuse notes

The site states that its deployed library contains sanitized educational material and excludes credentials, private employee data, local paths, and private repository URLs. Its source repository is described as private.

When reusing the material:

- preserve Syed Hasan’s credit for the Talent Atlas Build Library;
- preserve Instructor Harshith’s attribution for the Talent Lens reference materials;
- preserve Cody Shah’s credit for the Knowledge Graph Engineering Brief;
- consult the live source for its current licensing and reuse terms;
- never copy credentials or private data into prompts, issues, or screenshots;
- verify all technical and implementation claims against the current code and tests.

## Source evidence

This guide was prepared from the publicly accessible Talent Atlas Build Library, its rendered navigation and status disclosures, its eight public learner mirrors, and its public source manifest:

- Live library: https://outskill-learner-resources.vercel.app/
- Source manifest: https://outskill-learner-resources.vercel.app/sources/manifest.json

The creator attribution to Syed Hasan was supplied directly by Instructor Harshith for this learner-resource addition.
