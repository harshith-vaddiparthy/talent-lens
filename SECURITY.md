# Security Policy

Talent Lens is being designed for sensitive HR and talent information. Security reports are taken seriously even while the project is at an early frontend stage.

## Supported versions

Only the latest commit on `main` is currently supported with security fixes. Versioned releases have not started.

## Report a vulnerability

Do not open a public issue or discussion for a suspected vulnerability.

Use GitHub's private vulnerability reporting feature on this repository. Include:

- a concise description of the issue;
- affected files, routes, or commits;
- reproduction steps or a minimal proof of concept;
- potential impact;
- suggested mitigation, if known.

Do not include real employee records, production credentials, customer documents, or unnecessary personal information in the report.

## Response expectations

Maintainers will aim to acknowledge a valid report within seven days, investigate it, and coordinate remediation and disclosure based on severity. This is an open-source project, so response times are targets rather than a service-level agreement.

## Security boundary

The current repository contains a demonstration frontend. It does not yet provide production authentication, tenant isolation, role-based access control, audit logging, secure document ingestion, or hardened RAG defenses. Do not use it with real workforce data until those controls are implemented and independently reviewed.
