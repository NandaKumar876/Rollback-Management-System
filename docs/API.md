# HTTP API

Interactive Swagger UI is served at `http://localhost:4000/docs/`. The machine-readable contract is at `/openapi.json`. All application routes use `/api/v1`. Health and readiness are available at `/health` and `/ready`.

| Resource | Operations |
| --- | --- |
| auth | POST register, login, logout. GET/PATCH me |
| workspaces | GET/POST collection, PATCH by ID, GET/POST members |
| projects, environments | GET by workspaceId or projectId and POST creation |
| api-keys | GET/POST in environment, POST rotate or revoke by key ID |
| flags | GET/POST in environment, GET details and history, POST configure, kill or restore |
| evaluate | POST keys and context with bearer key |
| policies, rollouts | GET/POST in scope. GET rollout details, POST lifecycle action by ID |
| metrics | POST events with bearer key. GET time-window summaries with session |
| incidents | GET list or detail, POST acknowledge or resolve. GET detail with format=markdown |
| audit, notifications, events | GET scoped to workspaceId. Events streams SSE |
| playground | GET current run. POST start, stop, traffic or reset |

Registration accepts name, email and a password of at least 12 characters. Login returns the HTTP-only session cookie. Browser writes use JSON and the configured web origin. An environment key grants server-side evaluation and telemetry ingestion.

```json
{"keys":["new-checkout"],"context":{"userId":"checkout-user","appVersion":"2.0"}}
```

The response envelopes decisions under values and includes environmentId and projectId. For batched ingestion, send an events array of 1–200 records. Include eventId, projectId, environmentId, key, version, rolloutId (nullable), success, latencyMs, cohort, and ISO timestamp. Include optional category and synthetic. HTTP 202 returns accepted, duplicates and stale counts. Validation or scope failure aborts the batch.

GET metrics accepts environmentId, optional flagId, seconds (1–86,400) and an optional ISO end time. Lists generally support skip and take (default 50, maximum 200). Flags accept q for key/name search. Rollout mutations require revision. Flag mutations require version. HTTP 409 tells clients to refresh before retrying.

Errors use `{"error":{"code":"…","message":"…"}}`. Missing sessions or invalid machine credentials yield 401. Role failures yield 403. Missing scoped resources yield 404. Validation errors yield 422. Authentication throttling yields 429.
