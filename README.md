## Rollback Management System

**Release Smarter. Recover Faster.** Developed by Nanda Kumar R.

RMS limits the impact of a faulty release. An application ships two code paths and evaluates a flag through the server SDK. An operator can gradually expand exposure. If fresh treatment traffic repeatedly breaches a threshold, a persistent worker restores the last healthy feature configuration and opens an incident.

```mermaid
flowchart LR
  Browser --> Next[Next.js console] --> API[Express API]
  Checkout --> SDK --> API
  API --> DB[(PostgreSQL or local SQLite)]
  Worker --> DB
  DB -->|Notifications| API
  API -->|Server-sent events| Next
```

## Run locally

Use Node 24. From the repository root in PowerShell run:

```powershell
npm.cmd ci
npm.cmd run setup
npm.cmd run dev
```

Open http://localhost:3000, register, and create a workspace, project and environment. Setup creates local SQLite state without Docker or paid keys. The API serves Swagger at http://localhost:4000/docs/.

## Watch a rollback

Open **Demo playground → Start guided demo**. Follow a healthy 10% checkout rollout into a faulty 25% stage. Two consecutive unhealthy windows restore the 10% configuration. Open the incident timeline to see the triggering metrics and verification from subsequent traffic. Run `npm run demo` in a second terminal for the CLI walkthrough. [Demo guide](docs/DEMO.md)

## Integrate a feature

Build the workspace package with `npm run build -w @rms/sdk`. Issue an environment-scoped key in the console and supply it to your application server.

```typescript
import { RMSClient } from "@rms/sdk";
const rms = new RMSClient({ apiKey: process.env.RMS_API_KEY!, baseUrl: "http://localhost:4000" });
const enabled = await rms.isEnabled("new-checkout", { userId: "shopper-123" }, false);
```

Use evaluateMany and report to associate measured request outcomes with the evaluated version. The SDK batches events and caps cached decision reuse at five seconds. [SDK integration](docs/SDK.md)

## Repository

| Path | Responsibility |
| --- | --- |
| apps/web | Next.js App Router, React, Tailwind, Radix UI primitives, Recharts, Framer Motion and TanStack Query |
| apps/api | Express, Zod, session and key authentication, REST and SSE |
| apps/worker | Node.js health monitor, promotion, rollback and recovery |
| apps/demo | Synthetic checkout, standalone store and CLI |
| packages/sdk | JavaScript distribution and TypeScript declarations |
| packages/database | Prisma schema, migrations and transactional release services |
| packages/shared, packages/config | Targeting, health decisions, risk and logging |
| scripts, tests, .github/workflows | Setup, benchmarks, Vitest, Supertest, Playwright and CI |

## Verification and deployment

Install Chromium with `npx playwright install chromium`. Run `npm run verify` for lint, type checking, unit and integration tests, production builds and browser verification. Run `npm run benchmark` for measured uncached local HTTP evaluations. [Testing and measurements](docs/TESTING.md)

For hosting, set DATABASE_URL and RMS_DATABASE_PROVIDER=postgresql on both persistent services. Configure WEB_ORIGIN on the API and API_BASE_URL when building the web app. Review .env.example for port, polling and retention settings. The repository includes Render and Vercel configurations. [Deployment guide](docs/DEPLOYMENT.md)

## Limits and roadmap

Rollback changes feature configurations. Application binaries and infrastructure are managed separately. SDK telemetry waiting for delivery and interactive demo controls reside in process memory. Release decisions, jobs and incidents persist in SQL. Future work includes distributed rate limiting and larger-scale aggregation.

[Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API](docs/API.md) · [Rollouts](docs/ROLLOUT_ENGINE.md) · [Rollback](docs/ROLLBACK_ENGINE.md) · [Security](docs/SECURITY.md) · [MIT license](LICENSE)
