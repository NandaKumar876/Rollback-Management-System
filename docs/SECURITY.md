# Security model

Each browser session has a random token. The server stores its digest, checks expiration on access and deletes it on logout. The HTTP-only cookie uses SameSite=Lax and requires HTTPS in production. Password verification uses salted scrypt and a timing-safe comparison. Login and registration are rate limited.

Workspace membership governs administrative actions. Viewers read release data. Developers configure flags and rollouts. Administrators manage membership and environment credentials. An SDK credential can evaluate and submit telemetry for one environment. Rotation revokes the old digest in the same transaction that issues its replacement.

Set WEB_ORIGIN to the exact console origin. Keep API_BASE_URL server-side. Serve the application through TLS. Protect the database and its backups with infrastructure credentials. Anyone with direct database write access can alter release state or audit history. A compromised environment key can falsify telemetry for that environment. Revoke it and investigate affected rollouts.

The synthetic traffic controller accepts loopback destinations and is disabled in production by default. Its run controls live in API memory. Ordinary release monitoring is database-backed. Dependency auditing and tenant isolation tests cover specific failure modes. Perform an infrastructure and identity review before admitting production tenants.
