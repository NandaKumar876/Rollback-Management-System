# Progressive release engine

A rollout references one flag, its expected version, a policy and ordered stages. Each stage fixes exposure, observation duration, minimum treatment samples, automatic promotion and a snapshot of health rules. Exposures must strictly increase and cannot exceed 100%. Stage rules are immutable for the run.

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SCHEDULED
  DRAFT --> RUNNING
  SCHEDULED --> RUNNING
  RUNNING --> PAUSED
  PAUSED --> RUNNING
  RUNNING --> HEALTHY
  HEALTHY --> RUNNING
  HEALTHY --> PAUSED
  HEALTHY --> COMPLETED
  RUNNING --> ROLLED_BACK
  PAUSED --> ROLLED_BACK
  HEALTHY --> ROLLED_BACK
  DRAFT --> FAILED
  SCHEDULED --> FAILED
  PAUSED --> FAILED
  RUNNING --> FAILED
  HEALTHY --> FAILED
```

Starting or scheduling claims the flag by its current version. A competing rollout receives HTTP 409. Client actions supply the last observed revision. A successful transition increments it. Pausing suspends observations. Resuming starts a new observation interval and resets the breach streak. Cancellation ends the release and restores its baseline when it owned an active exposure.

The worker closes fixed disjoint windows. After a long outage it evaluates the latest complete window and breaks any older breach streak. It checks treatment freshness and minimum samples before declaring a stage healthy. A healthy stage promotes automatically only when configured. Manual promotion requires a healthy state. On promotion, the proven configuration becomes the new rollback baseline.

Deterministic allocation hashes the JSON tuple of feature key, environment ID, seed and user ID with SHA-256. The leading 48 bits map uniformly into [0, 100). Raising exposure with a stable seed preserves the prior cohort. Targeting uses conjunction over exact comparisons. Country and email domain are case-insensitive. Application versions and custom string attributes compare exactly.
