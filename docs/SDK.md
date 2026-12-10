# JavaScript and TypeScript SDK

Build `@rms/sdk` with `npm run build -w @rms/sdk`. For another repository use `npm pack -w @rms/sdk` and install the resulting archive. Keep the environment key on an application server. RMS has not published the package to the npm registry.

```ts
import { RMSClient } from "@rms/sdk";

const client = new RMSClient({
  apiKey: process.env.RMS_API_KEY!,
  baseUrl: process.env.RMS_BASE_URL ?? "http://localhost:4000",
  cacheTtlMs: 1000,
  timeoutMs: 2000,
  retries: 1
});

const context = { userId: "shopper-123", country: "IN", attributes: { tier: "pro" } };
const enabled = await client.isEnabled("new-checkout", context, false);
```

For correlated telemetry, call `evaluateMany(["new-checkout"], context)`. The result contains the project and environment and a decision for each flag. Measure the actual request duration and call `client.report(result, result.values[0], { success, latencyMs })`. Optional category and synthetic fields distinguish failure types and generated traffic. The SDK generates a stable UUID before queueing each event.

The local decision cache keys the requested flags and targeting context, defaults to one second and caps cached reuse at five seconds from request start. A request already in flight can finish later, subject to its timeout and retries. `refresh()` clears the cache immediately. `isEnabled` returns the supplied fallback on failure. `evaluateMany` throws when the API cannot produce a decision.

Retries use exponential backoff for transport errors, 429 and server errors. The default is one retry with a two-second deadline per attempt. The queue holds up to 1,000 events and sends batches of 100. A full queue returns false from report. Failed sends retain queued items for retry while the process lives. Call `await client.flush()` for a delivery barrier and `await client.shutdown()` before exit. Remote API URLs require HTTPS.
