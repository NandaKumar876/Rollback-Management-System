# Database design

The canonical Prisma model is in `packages/database/prisma/schema.prisma`. Setup selects SQLite or PostgreSQL and deploys the corresponding checked-in SQL migration into the configured database. SQL types differ between dialects. Both use the same domain model and constraints.

```mermaid
erDiagram
  User ||--o{ Session : authenticates
  User ||--o{ WorkspaceMember : joins
  Workspace ||--o{ WorkspaceMember : grants
  Workspace ||--o{ Project : contains
  Project ||--o{ Environment : contains
  Environment ||--o{ ApiKey : scopes
  Environment ||--o{ FeatureFlag : configures
  Environment ||--o{ RollbackPolicy : defines
  FeatureFlag ||--o{ FeatureConfiguration : versions
  FeatureConfiguration ||--o{ TargetingRule : selects
  FeatureFlag ||--o{ Rollout : releases
  RollbackPolicy ||--o{ Rollout : governs
  Rollout ||--|{ RolloutStage : advances
  Rollout ||--o| WorkerJob : schedules
  FeatureFlag ||--o{ MetricEvent : measures
  Rollout o|--o{ MetricEvent : attributes
  Rollout ||--o{ MetricAggregate : summarizes
  Rollout ||--o| Incident : triggers
  Incident ||--o{ IncidentEvent : records
  Workspace ||--o{ Notification : broadcasts
  Workspace o|--o{ AuditLog : records
```

A flag owns immutable configuration rows keyed by flag ID and version. The flag's version pointer advances even during restoration. This lets clients distinguish restored values from old telemetry. The healthy-version pointer and rollout baseline record health evidence before later exposure changes.

The unique `Incident.rolloutId` constraint prevents double creation. A unique event ID within a flag supports safe telemetry retry. An index on rollout, version and timestamp supports monitoring. The flag/timestamp index supports dashboard queries. A due-time index drives the worker poll.

Sessions store only a SHA-256 digest of a random cookie. API keys store only a digest. Audit and incident history belong to the workspace. The worker expires raw metrics and metric aggregates after the configured retention interval and removes expired sessions.

## Operating the schema

Run `npm run setup` after installation or a clean checkout. Repeated setup uses Prisma migration history. Back up PostgreSQL before a production migration and test restore separately. Keep dialect-specific migrations aligned when changing the canonical schema. Test deployments against a disposable PostgreSQL service in CI. A seeded release, scoped credentials and synthetic traffic can be provisioned through the guided playground.
