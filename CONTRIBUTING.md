# Contributing to Talent Lens

Thank you for helping build an evidence-first answer engine for HR and talent teams.

## Before you begin

- Search existing issues before opening a new one.
- Open an issue before undertaking a large feature or architectural change.
- Never include employee data, credentials, private documents, or customer information in code, screenshots, fixtures, or issue reports.
- Keep claims aligned with the repository's actual state. Planned RAG or enterprise behavior must not be presented as implemented.

## Local setup

Use Node.js 22 LTS and pnpm 10.15.0.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Development workflow

1. Create a focused branch from `main`.
2. Make the smallest coherent change that solves the issue.
3. Add or update tests when behavior changes.
4. Run all required checks.
5. Open a pull request using the repository template.

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

## Pull-request expectations

A good pull request explains:

- the problem and user impact;
- the chosen approach and important tradeoffs;
- how the change was verified;
- whether screenshots are relevant;
- any privacy, security, migration, or rollout implications.

Keep generated files and unrelated formatting changes out of the diff. Do not weaken validation or silently replace real checks with mocks merely to make CI pass.

## Product-specific guardrails

- Clearly label synthetic and demonstration data.
- Preserve dark-mode behavior until the product direction explicitly changes.
- Keep model providers behind adapters; Ollama and OpenAI must remain viable choices.
- Design answers around inspectable citations, not unsupported prose.
- Treat authentication, tenant isolation, access-aware retrieval, and auditability as prerequisites for real HR data.

## Reporting security issues

Do not disclose vulnerabilities in public issues. Follow [SECURITY.md](./SECURITY.md).

By contributing, you agree that your contributions are licensed under the Apache License 2.0 and that you will follow the [Code of Conduct](./CODE_OF_CONDUCT.md).
