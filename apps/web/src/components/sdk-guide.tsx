import {Panel} from "./ui";
export function SdkGuide(){return <Panel title="Server-side SDK integration"><div className="pad stack"><p>Build the workspace package with <code>npm run build -w @rms/sdk</code>. Issue an environment key in the console and provide it to your server through its environment.</p><pre className="code">{`import { RMSClient } from "@rms/sdk";

const rms = new RMSClient({
  baseUrl: process.env.RMS_BASE_URL,
  apiKey: process.env.RMS_API_KEY,
  cacheTtlMs: 1000
});

const decision = await rms.isEnabled(
  "new-checkout", { userId: "example-user" }, false
);`}</pre><p>Use evaluateMany to obtain the configuration version, rollout and cohort for outcome reporting. The default decision cache lasts one second and the hard limit is five seconds. Call refresh() to invalidate it immediately. Flush pending events with shutdown() before process exit.</p><a href="/docs/" className="textlink">Open interactive API reference</a></div></Panel>;}
