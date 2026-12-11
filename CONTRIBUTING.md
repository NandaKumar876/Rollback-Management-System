# Contributing

Use Node 24 and npm workspaces. Run npm ci and npm run setup from the repository root. Install Chromium with npx playwright install chromium.

Keep authorization checks inside protected write transactions. Preserve environment scoping, immutable flag versions and idempotent rollback. Add focused integration tests when changing those invariants. Keep SQLite and PostgreSQL migrations aligned.

Run npm run verify before submitting changes. Describe the user-visible behavior, verification results and migration steps in the pull request. Exclude credentials, local databases and build outputs.
