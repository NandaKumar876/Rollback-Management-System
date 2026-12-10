import { z } from "zod";
import type { cohorts } from "./statistics";

export const policySchema = z.object({
  maxErrorRate: z.number().min(0).max(1).default(0.05),
  maxP95: z.number().positive().default(800),
  minSuccessRate: z.number().min(0).max(1).default(0.95),
  maxErrorRegression: z.number().min(0).max(1).default(0.05),
  consecutive: z.number().int().min(1).max(100).default(3),
  windowSeconds: z.number().int().min(1).max(3600).default(10),
  freshnessSeconds: z.number().int().min(1).max(86400).default(30)
}).strict();
export type Policy = z.infer<typeof policySchema>;
export type Summary = ReturnType<typeof cohorts>;

export function health(stats: Summary, policy: Policy, minSamples: number, fresh: boolean) {
  const {treatment, control} = stats;
  if (!fresh || treatment.total < minSamples) return {decision:"INSUFFICIENT", reasons:[]} as const;
  const reasons: string[] = [];
  if (treatment.errorRate! > policy.maxErrorRate) reasons.push("Error rate");
  if (treatment.p95! > policy.maxP95) reasons.push("P95 latency");
  if (treatment.successRate! < policy.minSuccessRate) reasons.push("Success rate");
  if (control.total >= minSamples && treatment.errorRate! - control.errorRate! > policy.maxErrorRegression)
    reasons.push("Error regression against control");
  return {decision:reasons.length ? "UNHEALTHY" : "HEALTHY", reasons} as const;
}
