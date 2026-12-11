# Verification and benchmark

Use Node 24. From the root run npm ci, npm run setup, and npx playwright install chromium. Run npm run verify to execute ESLint, strict TypeScript, unit tests, integration tests, production builds and the browser walkthrough in sequence. A failing step returns a nonzero exit status.

Unit tests cover deterministic cohorts, targeting, lifecycle guards, percentiles, policy thresholds, risk and SDK fallback/cache behavior. Supertest exercises real Express routes with isolated migrated SQLite stores. The rollback test controls observation time, runs competing evaluations and checks the incident, audit record and SDK version over HTTP.

Playwright launches a separate web service on 3017, API on 4017 and monitor against a temporary database. The browser registers, completes onboarding, creates a feature, launches synthetic traffic and opens the incident timeline after recovery. GitHub Actions also provisions PostgreSQL 16, runs migrations twice and exercises manual restore.

Run npm run benchmark for a fresh measurement. On Windows 10.0.26300, Node 24.11.1, AMD Ryzen 5 7530U, 12 logical CPUs and 15 GiB RAM, 250 sequential uncached SDK evaluations against SQLite and loopback HTTP took 866 ms after 10 warmups. Throughput was 289 requests/s, P50 was 3.33 ms and P95 was 4.41 ms. This measures a single local workload.
