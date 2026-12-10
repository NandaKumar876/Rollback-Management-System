# System architecture

RMS controls branches already deployed in an integrating application. Operators publish feature configurations. The integrating server evaluates them and reports request outcomes. The recovery action updates a database snapshot pointer. Deployments, application binaries and external infrastructure remain under the application owner's control.

```mermaid
flowchart LR
  Browser --> Next[Next.js console]
  Next --> API[Express API]
  Store[Checkout server] --> SDK
  SDK -->|Evaluate and send outcomes| API
  API --> DB[(Prisma / SQL)]
  Worker -->|Poll jobs and evaluate closed windows| DB
  DB -->|Durable notifications| API
  API -->|Server-sent events| Next
```

## Boundaries

The API authenticates sessions or environment keys at the edge of each operation. Workspace members own projects. Environments own flags, policies and machine credentials. Flag keys are unique inside an environment. Scoped credentials determine the environment for evaluation. The ingestion service cross-checks project, environment, flag version and rollout identity on every batch.

The monitor owns no persistent decisions in memory. WorkerJob stores the next due time. Rollout stores the observed version, cursor, stage, revision and breach streak. A restarted worker reuses these fields. A serializable transaction writes the recovery result, incident, timeline, audit and notification together.

The browser subscribes to scoped notifications using EventSource. TanStack Query invalidates affected views and periodic queries update telemetry during quiet periods. The backend SDK performs fresh HTTP evaluation when its bounded cache expires.

## Feature evaluation

```mermaid
flowchart TD
  Request --> Authenticate[Hash key and resolve environment]
  Authenticate --> Flag[Find feature and current version]
  Flag --> Enabled{Enabled?}
  Enabled -->|No| Control
  Enabled -->|Yes| Rules{All targeting rules match?}
  Rules -->|No| Control
  Rules -->|Yes| Bucket[Hash feature, environment, seed and user]
  Bucket --> Compare{Bucket below exposure?}
  Compare -->|Yes| Treatment
  Compare -->|No| Control
  Control --> Return[Return version, cohort and rollout ID]
  Treatment --> Return
```

## Telemetry pipeline

```mermaid
flowchart LR
  Decision --> Outcome --> Batch[Bounded SDK buffer] --> Validate[Authenticate and validate batch]
  Validate --> Dedupe[Unique event ID per flag] --> Raw[(MetricEvent)]
  Raw --> Query[Historical cohort queries]
  Raw --> Window[Worker closed window]
  Window --> Aggregate[(MetricAggregate)]
  Window --> Policy[Health and risk decisions]
  Policy --> Incident
```

SQLite provides a low-friction local run. PostgreSQL supports independent persistent service hosts. Deploy only the console to a frontend serverless host. A persistent worker is required while all web clients are disconnected.
