# Talent Lens Enterprise Integration Blueprint

**Status:** Future-state architecture and implementation guide

**Last updated:** 2026-08-09

**Current product boundary:** Talent Lens currently implements the prompt-first frontend, Workspace Library preview, and the beginning of an ephemeral PDF RAG service. The enterprise integrations described here are not yet production features.

## Executive summary

Talent Lens should evolve from chat over uploaded PDFs into a governed workforce-intelligence layer across documents, HR applications, recruiting systems, analytics stores, and enterprise databases.

The important product promise is not “we have many connectors.” It is:

> Talent Lens answers workforce questions using only evidence the current user is allowed to access, explains the source of every material claim, and leaves a complete audit trail.

That promise requires six systems to work together:

1. Identity and tenant context
2. Source connectors
3. Policy enforcement
4. A shared HR semantic layer
5. Structured and unstructured retrieval
6. Evidence, audit, and lifecycle controls

An LLM must never receive unrestricted access to SAP, Workday, Oracle, SQL Server, or a document repository. It may propose an intent or query plan, but deterministic services approve, constrain, execute, redact, and record every source operation.

## Product principles

1. **Permissions before retrieval.** Determine tenant, user, role, attributes, and source authorization before searching or querying.
2. **Different data needs different retrieval.** Current metrics belong in governed live queries; policies and narrative documents belong in permission-aware RAG.
3. **The model is not a database administrator.** Models never hold database credentials or execute arbitrary SQL, OData, GraphQL, RFC, or REST calls.
4. **Evidence is part of the answer contract.** Every answer exposes source, freshness, filters, and relevant document pages or dataset fields.
5. **Deletion is an integration feature.** Revocation and source deletion must propagate to indexes, caches, replicas, and audit metadata.
6. **Ollama remains first-class.** Local/self-hosted inference is a real provider path, not a UI placeholder. OpenAI and Azure OpenAI are optional hosted paths.
7. **No connector is production-ready without certification.** Security, permission, sync, deletion, failure, and scale tests are required before general availability.

## Target architecture

```mermaid
flowchart LR
  User["Authenticated HR user"] --> Identity["SSO, SCIM, and tenant context"]
  Identity --> Policy["Policy decision and enforcement"]
  Policy --> Planner["Question planner"]

  Planner --> DocumentRoute["Document retrieval route"]
  Planner --> StructuredRoute["Structured-data route"]

  DocumentRoute --> Catalog["Source catalog and ACL projection"]
  Catalog --> Qdrant["Permission-aware document index"]

  StructuredRoute --> Semantic["HR semantic layer"]
  Semantic --> QueryGateway["Read-only query gateway"]
  QueryGateway --> HRIS["HRIS and ATS APIs"]
  QueryGateway --> Databases["Oracle, SQL Server, warehouses"]
  QueryGateway --> SAP["SAP supported APIs"]

  Qdrant --> Composer["Grounded answer composer"]
  HRIS --> Composer
  Databases --> Composer
  SAP --> Composer

  Composer --> Providers["Ollama, OpenAI, or Azure OpenAI"]
  Providers --> Evidence["Answer, citations, freshness, and audit"]
  Evidence --> User

  Audit["Audit and observability"] --- Policy
  Audit --- QueryGateway
  Audit --- Composer
```

### Trust boundaries

- The browser never receives provider secrets or source-system credentials.
- The application API authenticates the user and carries an immutable tenant/user context.
- A connector gateway runs inside the customer network or approved cloud boundary when the source cannot safely expose a public API.
- The query gateway permits only approved operations against approved schemas, views, APIs, fields, and row populations.
- The model provider receives the minimum redacted context required to answer.
- Audit events store references and policy decisions; raw sensitive content is excluded unless the customer explicitly configures secure retention.

## Integration categories

| Category | Representative systems | Primary use | Recommended retrieval mode |
| --- | --- | --- | --- |
| Identity | Microsoft Entra ID, Okta, Google Workspace | Authentication, groups, user lifecycle | OIDC/SAML plus SCIM |
| HRIS/HCM | Workday, SAP SuccessFactors, Oracle HCM, UKG, ADP, HiBob, BambooHR | Worker, organization, compensation, absence | Curated API or governed replication |
| ATS | Greenhouse, Lever, Ashby, iCIMS, Workday Recruiting | Candidates, roles, interviews, recruiting metrics | API plus webhook/incremental sync |
| Enterprise databases | Oracle, SQL Server, PostgreSQL, MySQL | Curated workforce facts and operational metrics | Read-only semantic query gateway |
| Warehouses/lakehouses | Snowflake, BigQuery, Databricks, Redshift | Historical and cross-system analytics | Governed SQL and semantic models |
| SAP data plane | SAP Gateway, SuccessFactors, HANA, Datasphere | Enterprise HR and workforce operations | Supported OData/API or curated analytical views |
| Document repositories | SharePoint, OneDrive, Google Drive, Box, S3 | Policies, reports, reviews, handbooks | Incremental ACL-aware indexing |
| Knowledge systems | Confluence, Notion | Procedures, decisions, team knowledge | API indexing with page-level ACLs |
| Collaboration | Microsoft Teams, Slack | Questions, notifications, approved knowledge | Bot/app surface; selective indexing only |
| Model providers | Ollama, OpenAI, Azure OpenAI | Embeddings and grounded generation | Provider adapter |
| Secrets and keys | HashiCorp Vault, AWS Secrets Manager, Azure Key Vault, GCP Secret Manager | Connector credentials and encryption | Runtime secret reference |
| Observability/SIEM | OpenTelemetry, Datadog, Splunk, Microsoft Sentinel | Health, audit, incidents | Structured events and traces |
| BI and semantic tools | Power BI, Tableau, Looker, dbt Semantic Layer | Defined metrics and governed analysis | Semantic API or approved query path |

The list is a roadmap, not a claim of current support. The common connector contract should make additional systems possible without changing the answer pipeline.

## Common connector contract

Every connector should implement the same lifecycle even when the vendor API is different.

```text
configure -> authenticate -> discover -> authorize -> sync/query
          -> normalize -> classify -> index/return -> observe
          -> revoke -> delete -> verify
```

### Required capabilities

```typescript
type ConnectorCapability =
  | "document_sync"
  | "structured_query"
  | "change_events"
  | "acl_sync"
  | "deletion_events"
  | "schema_discovery"
  | "health_check"

interface ConnectorAdapter {
  type: string
  capabilities: ConnectorCapability[]
  testConnection(): Promise<ConnectionHealth>
  discover(): Promise<SourceCatalog>
  sync?(cursor?: string): AsyncIterable<SourceChange>
  planQuery?(intent: QueryIntent): Promise<GovernedQueryPlan>
  executeQuery?(plan: ApprovedQueryPlan): Promise<StructuredEvidence>
  resolvePermissions(subjects: IdentitySubject[]): Promise<AclProjection>
  delete(resource: SourceResource): Promise<DeletionReceipt>
}
```

The interface is conceptual. Production code may use Python protocols, typed events, and separate document/query adapters, but these responsibilities must remain explicit.

### Source registration

An administrator registers a source with:

- Tenant and environment
- Connector type and deployment location
- Human-readable owner and technical owner
- Authentication method and secret reference
- Approved resources, schemas, sites, drives, folders, or views
- Allowed data classifications
- Sync or live-query mode
- Data residency region
- Retention and deletion policy
- Health and alerting thresholds

Credentials are stored in a secret manager. Talent Lens stores only a reference, rotation metadata, and the minimum non-secret configuration.

### Normalized source envelope

Every indexed document, structured result, and event should carry a common metadata envelope:

```json
{
  "tenant_id": "tenant_opaque_id",
  "source_id": "source_opaque_id",
  "resource_id": "vendor_stable_id",
  "resource_version": "vendor_etag_or_change_token",
  "source_type": "sharepoint",
  "title": "Retention Policy",
  "owner_ref": "directory_subject_id",
  "classification": "confidential_hr",
  "acl_subjects": ["group:hrbp", "user:opaque_id"],
  "observed_at": "2026-08-09T00:00:00Z",
  "source_updated_at": "2026-08-08T15:00:00Z",
  "residency": "customer_selected_region",
  "deletion_state": "active"
}
```

Do not put raw credentials, private email addresses, or unnecessary PII in the envelope.

## Retrieval modes

### 1. Live governed query

Use when freshness matters and the authoritative system can answer safely:

- Current headcount
- Open requisitions
- Leave balances
- Compensation totals
- Position status
- Current organization hierarchy

The planner emits a business intent such as `headcount by department for active workers as of today`. The semantic layer maps it to an approved metric and the query gateway produces a parameterized, read-only query. A deterministic policy check approves the plan before execution.

### 2. Controlled replication

Use when cross-system analysis, performance, or vendor rate limits make live queries unsuitable:

- Historical workforce snapshots
- Recruiting funnel history
- Organization changes over time
- Aggregated compensation analytics
- Cross-source dashboards

Replication lands only approved fields in a governed tenant store. It must preserve lineage, source timestamps, deletion markers, and access attributes. It is not a license to copy entire HR databases.

### 3. Document indexing

Use for narrative and semi-structured evidence:

- Policies and handbooks
- Benefits documents
- Workforce reports
- Approved performance-review material
- Job architecture and competency frameworks
- Recruiting guides and interview rubrics

The index stores chunks, embeddings, citations, classification, and permission metadata. Qdrant is a retrieval index, not the source of truth.

### 4. Event-driven synchronization

Use vendor webhooks, change feeds, or event buses to reduce staleness. Events are signals to re-read the authoritative object; do not trust an unsigned webhook body as the final record. Verify signatures, deduplicate event IDs, retry idempotently, and reconcile periodically because webhooks can be delayed or lost.

## Identity and permission architecture

### Authentication

- Prefer OIDC for modern web login.
- Support SAML 2.0 where the customer identity provider requires it.
- Require MFA and conditional access through the customer's identity provider rather than reimplementing them.
- Bind each session to an immutable tenant ID and directory subject ID.

### Provisioning

Use SCIM 2.0 for user and group lifecycle when available:

- Create and deactivate users
- Synchronize groups and membership
- Map directory groups to Talent Lens roles
- Remove access promptly when employment or assignment changes

Just-in-time provisioning may support pilots, but it does not replace reliable deprovisioning.

### Authorization model

Use role-based and attribute-based rules together:

- Roles: employee, manager, recruiter, HRBP, HR leader, data steward, integration admin, auditor
- Attributes: tenant, country, legal entity, department, management chain, worker type, case assignment
- Resource properties: source, classification, region, owner, subject population, sensitivity
- Action: discover, retrieve, query, export, configure, audit

Evaluate policy before retrieval and again before evidence is returned. Post-retrieval checks catch classification changes or over-broad source results.

### ACL projection for document RAG

For SharePoint, Drive, Box, Confluence, or Notion:

1. Read the source ACL and inheritance chain.
2. Resolve vendor principals to immutable directory subject IDs.
3. Store the projected ACL beside every chunk.
4. Apply the user's allowed-subject filter inside vector retrieval, not after top-k retrieval.
5. Re-index ACL changes without requiring content changes.
6. Tombstone content immediately when access is removed, then reconcile deletion asynchronously.

Fail closed when a principal cannot be mapped. Unknown permissions must never become public access.

## HR semantic layer

Raw schemas differ between customers and vendors. The semantic layer provides governed definitions for concepts such as:

- Active employee and worker
- Headcount and FTE
- Voluntary and regrettable attrition
- Time to hire and time to fill
- Cost per hire
- Internal mobility
- Manager span
- Compensation band and compa-ratio
- Absence and leave rate
- Representation and promotion rate

Each metric definition should include:

- Business definition and owner
- Source fields and transformation
- Effective-date behavior
- Included and excluded worker populations
- Time zone and currency rules
- Minimum cohort size
- Permitted dimensions
- Version and approval history
- Data-quality checks

The model chooses only among approved definitions. It cannot invent a metric formula from column names.

## Safe structured-query gateway

### Mandatory controls

- Read-only identities and database transactions
- Allowlisted connections, schemas, views, procedures, fields, and functions
- Parameterized statements; no string-concatenated user input
- Parser/AST validation before execution
- Explicit rejection of DDL, DML, administrative, file, network, and extension commands
- Row, time, memory, concurrency, and cost limits
- Row-level and column-level security
- PII masking or tokenization before model context is built
- Small-cohort suppression and aggregation thresholds
- Query-plan and result-shape logging
- Result-size limits before model generation
- Kill switches by tenant, connector, and query class

### Execution sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as Planner
  participant S as Semantic layer
  participant A as Policy engine
  participant G as Query gateway
  participant D as Data source

  U->>P: Workforce question
  P->>S: Business intent
  S->>A: Candidate metric and dimensions
  A-->>S: Allowed fields and population
  S->>G: Parameterized governed plan
  G->>G: Parse, allowlist, limit, and classify
  G->>D: Read-only execution
  D-->>G: Rows
  G->>G: Mask, aggregate, suppress, and limit
  G-->>U: Structured evidence plus lineage
```

## Evidence contract

Every completed answer should make its evidence inspectable.

### Document evidence

- Source system and repository
- Document title and stable source ID
- Page, section, or block location
- Quoted supporting passage
- Source update time and index observation time
- Access policy applied
- Chunk ID and retrieval score where meaningful

### Structured evidence

- Source system and governed dataset/view
- Metric-definition version
- Source freshness
- Filters, cohort, and date range
- Aggregation and suppression rules
- Query execution ID
- Live-query or snapshot indicator
- Missing, inaccessible, or stale sources

Example:

> Voluntary attrition was 11.4% in Q2 for the approved North America employee cohort.
>
> Evidence: Workforce Snapshot view, refreshed 8 minutes ago; Attrition metric v3.2; FY26 Retention Policy, page 14. Groups below the configured privacy threshold were suppressed.

The UI should let an authorized user inspect evidence without exposing hidden rows or documents.

## Integration implementation guides

### Microsoft Entra ID and Okta

**Purpose:** enterprise login, groups, role mapping, and deprovisioning.

**Approach:**

- Configure OIDC or SAML through tenant-specific metadata.
- Store issuer, client ID, signing metadata, and secret references separately per tenant.
- Validate issuer, audience, nonce, state, signature, and token time claims.
- Use SCIM for user/group sync and deactivation.
- Map directory groups to governed application roles; do not trust role claims supplied by the browser.
- Record login, role resolution, and policy decision IDs without logging tokens.

**Acceptance:** single sign-on, group change, deactivation, tenant isolation, replay protection, and signing-key rotation tests pass.

### Workday, Oracle HCM, and SAP SuccessFactors

**Purpose:** authoritative worker, organization, job, compensation, absence, and talent data.

**Approach:**

- Prefer supported reports/APIs with a narrowly scoped integration identity.
- Register only approved domains and fields.
- Normalize effective-dated records without discarding source history.
- Land curated analytics snapshots when repeated live queries would overload the platform.
- Resolve organization and management hierarchies into the semantic layer.
- Treat compensation, health, performance, and demographic fields as separately controlled classifications.
- Propagate terminations and privacy deletions through replica and index tombstones.

**Do not:** scrape UI pages, share administrator credentials, or copy every object “for future use.”

**Acceptance:** effective dates, incremental changes, rate limits, permission failures, deleted workers, field masking, and reconciliation are tested with synthetic data.

### SAP Gateway, HANA, and Datasphere

**Purpose:** supported access to SAP-governed HR and enterprise facts.

**Approach:**

- Prefer official OData services, approved BAPIs/RFCs, CDS views, Datasphere models, or supported HANA analytical views.
- Work with the customer SAP team to preserve application authorization and business logic.
- Use a customer-hosted connector agent when direct network access is inappropriate.
- Make SAP client, company code, controlling area, legal entity, and effective-date behavior explicit in the semantic mapping.
- Apply service-level allowlists and response-size limits.

**Do not:** query internal SAP tables directly merely because a database connection is technically possible. Raw tables can bypass application logic, authorizations, and semantic interpretation.

**Acceptance:** authorization objects, pagination, throttling, data types, effective dates, and source-system audit correlation are verified in the customer's non-production environment.

### SQL Server, Oracle Database, PostgreSQL, and MySQL

**Purpose:** query curated operational and analytical facts.

**Approach:**

- Use a read-only service identity and TLS.
- Permit only curated views or stored procedures owned by the customer data team.
- Discover schemas into a catalog, then require explicit steward approval before enabling them.
- Map approved columns to semantic concepts and classifications.
- Route every request through the structured-query gateway.
- Use connection pooling with tenant/source isolation and short timeouts.

**Acceptance:** injection, forbidden statements, timeout, large result, revoked credential, row security, failover, and audit tests pass.

### Snowflake, BigQuery, Databricks, and Redshift

**Purpose:** historical workforce analytics and cross-system reporting.

**Approach:**

- Use workload identities or key-pair/service-principal authentication instead of personal credentials.
- Isolate Talent Lens in its own role, warehouse/project, and query budget.
- Prefer governed views, row-access policies, masking policies, and an existing semantic layer.
- Attach query tags/labels containing opaque tenant and execution IDs for audit correlation.
- Enforce scan/cost limits and cancel expensive plans before execution.

**Acceptance:** role isolation, cost controls, warehouse suspension, regional boundaries, masked columns, and lineage metadata are verified.

### Greenhouse, Lever, Ashby, and iCIMS

**Purpose:** recruiting pipeline, requisition, candidate, interview, and time-to-hire evidence.

**Approach:**

- Use the narrowest API scopes and separate read-only integration credentials.
- Sync incrementally using supported update timestamps, cursors, or webhooks.
- Keep candidate PII and interview feedback in restricted classifications.
- Deduplicate people without exposing raw personal identifiers to the model.
- Define recruiting metrics through the semantic layer because stage definitions differ by customer.
- Honor candidate deletion and retention requests across replicas and indexes.

**Acceptance:** webhook verification, pagination, stage changes, duplicate candidates, deleted candidates, restricted notes, and vendor rate limits are tested.

### SharePoint and OneDrive

**Purpose:** policies, reports, handbooks, and team documents.

**Approach:**

- Use Microsoft Graph with application or delegated access selected per deployment.
- Restrict access to approved sites, drives, libraries, and file types.
- Use delta queries/change tokens for incremental sync.
- Project users, groups, links, inheritance, and sensitivity labels into chunk ACLs.
- Extract document text in an isolated processing service; scan content before indexing.
- Reconcile permission changes and deletions on a schedule even when events are enabled.

**Acceptance:** inherited ACLs, group membership, link sharing, sensitivity labels, moved files, renamed files, version changes, revocation, and deletion propagation pass.

### Google Drive

**Purpose:** policies and approved workforce documents stored in Google Workspace.

**Approach:**

- Use a customer-controlled OAuth application or service account with carefully approved domain-wide delegation only when required.
- Restrict drives, folders, MIME types, and owners through source configuration.
- Read Drive permissions and shared-drive membership into the ACL projection.
- Track changes with the Drive changes feed and periodically reconcile.
- Treat link-shared items according to customer policy; do not assume “anyone with link” belongs in an enterprise index.
- Remove indexed chunks when a permission or file is removed.

**Acceptance:** shared drives, inherited permissions, groups, external users, shortcuts, revisions, link sharing, and deletion are verified.

### Box, Amazon S3, Confluence, and Notion

**Purpose:** controlled files and knowledge content.

**Approach:**

- Use vendor-supported APIs and event feeds.
- Scope Box to approved enterprises/folders and preserve collaboration ACLs.
- Scope S3 to explicit buckets/prefixes with an IAM role, object encryption, versioning, and deletion events.
- Preserve Confluence space/page restrictions and Notion workspace/page access when their APIs expose sufficient detail.
- If a platform cannot provide reliable object-level permissions, restrict the connector to a pre-approved collection with one explicit Talent Lens access policy.

**Acceptance:** nested permissions, moved objects, versioning, external collaborators, events, throttling, and deletion are tested.

### Slack and Microsoft Teams

**Purpose:** an approved question surface, notifications, and selective knowledge—not indiscriminate surveillance.

**Approach:**

- Start with a bot/app that sends questions to Talent Lens and returns citations.
- Require explicit user identity mapping and preserve the same policy context as the web application.
- Avoid indexing direct messages or private channels by default.
- Index a channel only after administrative approval, member-policy design, retention review, and user disclosure.
- Do not post sensitive answers into a channel merely because the requester can access the source; channel recipients also need authorization.
- Keep notification payloads minimal and link back to the protected web experience for sensitive details.

**Acceptance:** channel membership changes, bot installation scopes, message deletion, retention, unauthorized recipients, and link unfurling are verified.

### Ollama, OpenAI, and Azure OpenAI

**Purpose:** embeddings and grounded answer generation behind one provider contract.

**Approach:**

- Keep embedding and generation adapters separate from ingestion, retrieval, policy, and citation logic.
- Lock the embedding provider/model for an index version; changing it triggers controlled re-indexing.
- Expose provider availability without exposing keys or internal endpoints.
- Minimize and redact context before hosted-provider calls.
- Support Ollama base URL and model configuration for customer-hosted inference.
- Support OpenAI and Azure OpenAI through server-side credentials, regional controls, and customer-approved data settings.
- Record provider, model, configuration version, request ID, and latency without logging raw sensitive prompts by default.

**Acceptance:** provider outage, timeout, rate limit, model mismatch, context limit, re-index requirement, redaction, and no-answer behavior pass using fake providers; optional live smoke tests are separate.

### Power BI, Tableau, Looker, and semantic layers

**Purpose:** reuse approved metrics and deliver governed insights.

**Approach:**

- Prefer an existing customer semantic model over reverse-engineering dashboard SQL.
- Ingest metric definitions, dimensions, and lineage when the platform exposes them.
- Query only certified datasets or explores.
- Link Talent Lens evidence back to the governed report or dataset.
- Treat exports as controlled data operations subject to the same policy and audit rules.

**Acceptance:** certified-source filtering, user impersonation/delegation, row security, refresh state, stale extracts, and export restrictions are verified.

### Vaults, key managers, and customer-managed keys

**Purpose:** keep credentials out of code, configuration files, logs, and model context.

**Approach:**

- Store a secret reference in Talent Lens and retrieve the value at runtime.
- Prefer short-lived workload credentials over static secrets.
- Separate encryption keys by tenant and environment where the deployment model requires it.
- Rotate credentials without re-creating the connector.
- Audit secret access separately from source queries.
- Never copy OAuth refresh tokens or database passwords into learner materials, support tickets, or chat transcripts.

**Acceptance:** rotation, revocation, unavailable vault, wrong tenant, expired credential, and audit tests pass.

### OpenTelemetry, Datadog, Splunk, and Microsoft Sentinel

**Purpose:** operational health, investigation, and compliance evidence.

**Approach:**

- Emit traces across request, policy decision, connector call, retrieval, provider call, and response.
- Emit metrics for sync lag, indexing throughput, error rate, query latency, provider availability, and deletion backlog.
- Emit structured security/audit events to the customer SIEM.
- Use opaque identifiers; exclude credentials, raw document text, model prompts, answers, and employee PII from standard telemetry.
- Make audit retention configurable by customer policy and region.

**Acceptance:** correlation IDs, redaction, sampling, SIEM delivery, outage buffering, access control, and retention are verified.

## Ingestion and synchronization lifecycle

### Initial sync

1. Test authentication and network reachability.
2. Discover only configured resources.
3. Estimate volume, classifications, and permission complexity.
4. Require data-owner approval for the final scope.
5. Sync metadata and ACLs before content.
6. Parse, classify, chunk, and embed approved content.
7. Reconcile counts and failures against the source.
8. Publish source health only after validation passes.

### Incremental sync

- Store vendor cursors/change tokens per source partition.
- Make every event idempotent.
- Retry with exponential backoff and jitter.
- Send poison events to a reviewable dead-letter queue.
- Re-read the source object rather than trusting event payload content.
- Check permissions before content updates.
- Periodically perform a full metadata reconciliation.

### Revocation and deletion

1. Mark the resource unavailable for retrieval immediately.
2. Remove or tombstone chunks, cached evidence, and replicas.
3. Invalidate derived answers where the product stores them.
4. Preserve the minimum lawful audit record without retaining deleted source content.
5. Obtain a deletion receipt from every affected subsystem.
6. Surface backlog or failure to administrators.

Deletion is complete only when verification confirms that the resource can no longer be retrieved.

## Source health model

Every integration should expose:

- `healthy`, `degraded`, `failing`, `paused`, or `revoked`
- Last successful authentication
- Last successful sync/query
- Source freshness and cursor age
- Items discovered, indexed, skipped, quarantined, and deleted
- Permission-sync lag
- Error category and safe remediation message
- Credential-expiry/rotation status
- Rate-limit status
- Reconciliation result

Health endpoints and dashboards must not return secrets or sensitive source samples.

## Administrative product surfaces

### Integrations

- Connection wizard and deployment choice
- Scope and credential-reference configuration
- Test connection and permission preview
- Sync schedule and health
- Pause, rotate, revoke, and delete actions

### Data catalog

- Source owner and data steward
- Resource schema or document collection
- Classification, region, retention, and freshness
- Approved metrics and lineage
- Access-policy summary

### Access policies

- Role and attribute rules
- Source, field, cohort, and action restrictions
- Policy simulator using synthetic identities
- Versioned review and approval

### Source health

- Sync lag, failures, rate limits, and indexing backlog
- Permission and deletion reconciliation
- Provider availability and model/index compatibility

### Audit explorer

- User, tenant, action, source, policy decision, and execution ID
- Evidence returned and fields suppressed
- Exportable records restricted to authorized auditors

### Metric definitions

- Business definition and owner
- Source mapping, formula, dimensions, exclusions, and effective dates
- Approval and version history

## API and event boundary

Suggested control-plane endpoints:

```text
POST   /integrations
POST   /integrations/{id}/test
GET    /integrations/{id}/catalog
POST   /integrations/{id}/sync
POST   /integrations/{id}/pause
POST   /integrations/{id}/rotate
DELETE /integrations/{id}
GET    /integrations/{id}/health
GET    /integrations/{id}/audit
```

Suggested internal events:

```text
source.registered
source.connection_verified
source.sync_started
source.resource_changed
source.permission_changed
source.resource_deleted
source.sync_completed
source.sync_failed
source.revoked
index.resource_tombstoned
deletion.verified
```

Events should include opaque tenant/source/resource IDs, schema version, occurrence time, trace ID, and idempotency key. Sensitive content stays in the protected data plane.

## Deployment models

### Managed control plane plus customer connector agent

Recommended for sources inside private networks:

- Talent Lens hosts the web/control plane.
- A signed, updateable connector agent runs in the customer environment.
- The agent makes outbound mutually authenticated connections.
- Source credentials remain in the customer secret manager.
- Policies determine whether raw content, redacted chunks, embeddings, or only aggregates leave the environment.

### Customer-hosted deployment

Recommended for strict residency or isolation requirements:

- Web, RAG, Qdrant, connector gateway, and Ollama can run inside the customer boundary.
- OpenAI/Azure OpenAI remains optional and policy-controlled.
- The same connector and evidence contracts apply.

### SaaS direct API

Suitable only when the vendor API, customer security posture, and data classification permit it. Use tenant-specific credentials, regional processing, private networking where available, and strict scope boundaries.

## Security and privacy baseline

Before any real HR source is connected, require:

- SSO and reliable deprovisioning
- Tenant-isolated storage, queues, indexes, and encryption context
- Role- and attribute-based source authorization
- Private networking or customer-hosted connector where appropriate
- Vault-managed credentials and rotation
- Encryption in transit and at rest
- PII classification, masking, and minimization
- Small-cohort suppression
- Malware/file scanning for uploads and repositories
- Prompt-injection isolation for documents
- Complete query, policy, connector, and deletion audit trails
- Retention, legal-hold, and deletion controls
- Regional data-residency enforcement
- Incident response and connector kill switches
- Independent security review before production workforce data

## Failure handling

| Failure | Required behavior |
| --- | --- |
| Credential expired | Mark source degraded, stop protected operations, alert owner, preserve cursor |
| Permission API unavailable | Fail closed for affected content; do not reuse stale broad access indefinitely |
| Rate limited | Back off, respect retry guidance, expose lag, avoid retry storms |
| Partial sync | Preserve last verified version, quarantine failed items, reconcile counts |
| Webhook replay | Verify signature/time, deduplicate event ID, make handling idempotent |
| Query too expensive | Reject before execution with a bounded alternative |
| Result contains restricted fields | Mask/drop before provider context and record policy action |
| Provider unavailable | Preserve evidence/query state and return a concrete provider-health message |
| Deletion failure | Keep resource retrieval-blocked, retry, alert, and expose backlog |
| Cross-tenant identifier | Reject, alert security telemetry, and return no source detail |

## Connector certification

A connector moves from experimental to generally available only when it passes:

### Functional tests

- Authentication and credential rotation
- Discovery and scope restrictions
- Initial and incremental sync
- Pagination, cursors, and rate limits
- Move, rename, version, and deletion behavior
- Live-query result mapping where applicable

### Permission tests

- Direct user access
- Group access and nested groups where supported
- Inherited and link-based access
- Access removal without content change
- Unknown/unmappable principals fail closed
- Cross-tenant isolation

### Security tests

- Injection and malicious source content
- Credential and token redaction
- SSRF and unsafe URL handling
- File type, archive, and size limits
- Least-privilege scope validation
- Audit completeness

### Reliability tests

- API outage and timeout
- Retry/idempotency
- Duplicate and out-of-order events
- Reconciliation after missed events
- Large tenant and back-pressure behavior
- Disaster recovery of cursors and catalog state

### Lifecycle tests

- Source pause and resume
- Credential revocation
- User deprovisioning
- Resource deletion
- Tenant deletion
- Verified removal from indexes, caches, and replicas

## Implementation roadmap

### Phase 0: current local product slice

- Prompt-first PDF chat
- Session-scoped document lifecycle
- Embedded Qdrant
- Page-level citations
- Ollama and OpenAI provider adapters
- Honest Workspace Library preview

No enterprise source should be connected in this phase.

### Phase 1: platform contracts

- Connector interface and source catalog
- Tenant/user identity context
- Policy decision/enforcement boundary
- Evidence and audit schemas
- Secret references and connector health
- Synthetic PostgreSQL source and mock SAP/HRIS APIs

### Phase 2: governed document sources

- SharePoint/OneDrive first
- Google Drive second
- ACL projection and group resolution
- Incremental sync, reconciliation, and deletion receipts
- Source-health and data-catalog screens

### Phase 3: structured workforce data

- Curated SQL Server and Oracle views
- HR semantic layer and metric registry
- Read-only query gateway
- Masking, cohort suppression, query limits, and audit

### Phase 4: HR applications and recruiting

- One customer-selected HRIS/HCM connector
- One customer-selected ATS connector
- Effective-dated normalization
- Webhook/incremental sync and privacy deletion

### Phase 5: SAP and enterprise deployment

- SAP supported APIs/Datasphere/HANA views with customer SAP team
- Customer-hosted connector agent
- Private networking, CMK, regional controls, and SIEM delivery
- Formal connector certification and security review

### Phase 6: collaboration and analytics surfaces

- Slack/Teams question interfaces with protected evidence links
- Certified Power BI/Tableau/Looker semantic sources
- Cross-source planning, with policies applied independently to every subquery

## Local learner implementation

Learners can reproduce the architecture without enterprise credentials:

1. Use synthetic PostgreSQL tables for workers, positions, and requisitions.
2. Expose a mock SAP OData service with a small read-only schema.
3. Use a local folder or synthetic Drive fixture for document sync.
4. Model two tenants and multiple roles to prove isolation.
5. Implement a deterministic semantic metric such as active headcount.
6. Use Ollama locally or a fake provider in automated tests.
7. Demonstrate a cited answer that combines a structured metric with a policy passage.
8. Revoke one user's access and prove the same evidence can no longer be retrieved.
9. Delete a source object and verify its index tombstone and deletion receipt.

Never use real employee or candidate data in a learner repository.

## Definition of done for the enterprise integration layer

Talent Lens can be described as an enterprise integration platform only when:

1. Every request has authenticated tenant and user context.
2. Every source has an owner, classification, region, retention policy, and health state.
3. Document retrieval filters by source permissions inside the search operation.
4. Structured queries use approved semantic definitions and deterministic enforcement.
5. Models cannot execute unrestricted source commands.
6. Answers expose evidence, freshness, filters, and inaccessible sources.
7. Revocation and deletion propagate across content, indexes, replicas, and caches.
8. Connector and provider secrets remain outside code, logs, browsers, and model context.
9. All connector certification suites pass with synthetic and customer-approved non-production data.
10. Security, privacy, legal, and data owners approve the deployment for its intended workforce data.

Until then, integrations should be labelled experimental, preview, or planned according to their real verification state.

## Recommended commercial positioning

Avoid positioning Talent Lens as merely “Perplexity for company databases.” That phrase understates the product and encourages unsafe architecture.

The stronger promise is:

> Talent Lens is a permission-aware workforce intelligence system that explains every answer using governed enterprise evidence.

That positions the semantic layer, policy controls, evidence contract, and connector governance—not the chat box—as the durable product value.
