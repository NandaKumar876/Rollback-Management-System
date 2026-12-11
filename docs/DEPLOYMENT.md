# Deployment

Use Node 24 and install from the root lockfile. Create a PostgreSQL database with TLS, backups and a role permitted to apply migrations. Provide its connection string through the host secret store as DATABASE_URL. Set RMS_DATABASE_PROVIDER=postgresql on the API and worker.

1. Review render.yaml before importing it into Render. Both service definitions select paid persistent compute. Supply the same database URL to both services and the HTTPS console origin as WEB_ORIGIN on the API.
2. The build command installs development tools and runs setup. This generates the selected Prisma client and applies checked-in migrations. Test migrations on a restored backup before a production rollout.
3. Start the API with node --import tsx apps/api/src/main.ts and the worker with node --import tsx apps/worker/src/main.ts from the repository root. Enable automatic process restart. Check /ready and inspect due jobs and worker heartbeat timestamps.
4. Import the repository into Vercel, select apps/web as the root, use the Next.js preset and supply API_BASE_URL as the HTTPS address of the API before building. Enable access to workspace files outside that directory. The frontend proxies browser requests and cookies to the API.
5. Register a test account, provision an environment and exercise a scoped SDK evaluation before admitting production traffic.

Local SQLite has no hosting cost. Persistent worker compute, database storage, backups, bandwidth and uptime can incur charges. Free hosting has service-specific limitations. Review the provider plans before provisioning. [Render free service limits](https://render.com/docs/free) · [Vercel monorepos](https://vercel.com/docs/monorepos)
