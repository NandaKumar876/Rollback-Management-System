# RMS implementation ledger

Phase 1 is active. Starting history: 0 commits. First pushed change: e135cac (ignore credentials, local databases and generated artifacts). The checkpoint records the preceding verified push. Use `git rev-list --count HEAD` for the live count, which also equals new commits in this initially empty repository.

| Phase | Deliverable | Verification gate |
| --- | --- | --- |
| 1 | npm workspaces, strict TypeScript, environment contract and local tooling | Install and validate workspace manifests |
| 2 | Relational schema, migrations, local SQLite and production PostgreSQL | Initialize a fresh database and check constraints |
| 3 | Sessions, workspace membership, roles and environment keys | Cross-tenant denial and session expiry tests |
| 4 | Versioned flags, targeting and deterministic allocation | Stable cohorts across increasing exposure |
| 5 | Scheduled rollouts and validated stage transitions | Prevent concurrent configuration changes |
| 6 | Deduplicated telemetry and cohort aggregation | Verify percentiles and fixed time windows |
| 7 | Worker recovery, atomic rollback, incidents and outbox | Repeat evaluations without duplicate incidents |
| 8 | Server-side SDK with bounded caching and batched telemetry | Exercise timeout, fallback and refresh |
| 9 | Next.js console with accessible operational views | Browser workflows against the real API |
| 10 | Isolated checkout simulator and guided traffic scenario | Observe rollout, fault, restore and recovery |
| 11 | Integration tests, security review and throughput benchmark | Record passing checks and actual measurements |
| 12 | CI, deployment templates and operator documentation | Verify clean checkout, build, tests and remote SHA |

## Decisions

Use independent Express and worker processes sharing one durable database. Restore immutable feature configuration snapshots. Scope machine credentials to an environment and browser sessions to workspace membership. Use SQLite for local development without Docker and PostgreSQL for hosting.

## Verification

The repository cloned empty on main. The configured origin matched the requested repository. Git accepted the first push. No application tests have run. Only .gitignore existed at the first checkpoint. Next task is workspace initialization.
