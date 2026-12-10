# Automatic configuration rollback

The worker compares treatment traffic against the stage's frozen policy in disjoint windows. It evaluates maximum error rate, maximum P95 latency, minimum success rate, and error-rate increase relative to control. A control comparison requires enough control samples. Fresh treatment observations and minimum treatment sample size are prerequisites for promotion and rollback.

```mermaid
sequenceDiagram
  participant S as SDK
  participant A as API
  participant D as SQL
  participant W as Worker
  S->>A: Send versioned outcome batch
  A->>D: Persist scoped unique events
  W->>D: Read due job and matching window
  W->>W: Check sample size, freshness and streak
  W->>D: Begin serializable recovery transaction
  W->>D: Copy baseline to a new flag version
  W->>D: Stop rollout and release flag ownership
  W->>D: Read back restored evaluation
  W->>D: Persist incident, audit and notifications
  W->>D: Commit and schedule recovery observation
  A-->>S: Serve restored configuration on next evaluation
  S->>A: Record outcomes on restored version
  W->>D: Verify healthy recovery traffic and finish job
```

## Decision evidence

A breach increments the persisted streak. A healthy or insufficient window clears it. The unique window key prevents double counting. A rolled-back release cannot reenter active progression. Repeated restoration returns the existing incident. An SDK cache may continue serving a prior decision until its bounded TTL expires. The API reads the current version directly.

The incident stores the failing version, restored version, triggering thresholds and statistics. The timeline distinguishes evaluation readback from verified healthy traffic. Recovery can remain pending when traffic stops. Acknowledgment and resolution are explicit operator actions.

## Risk score

The deterministic score adds bounded contributions from error regression (25 points), latency regression (20), exposure (10), recent flag incidents (10), sample uncertainty (10), freshness (10) and consecutive breaches (15). Scores below 25 are LOW, 25–49 MEDIUM, 50–74 HIGH, and 75–100 CRITICAL. The score explains monitoring evidence. Individual policy thresholds drive automatic recovery. Future work could calibrate contributions against labeled incidents and evaluate drift on held-out releases.
