import type { Summary, Policy } from "./health";

const clamp = (value: number) => Math.max(0, Math.min(1,value));

export function risk(s: Summary, p: Policy, exposure: number, incidents: number, minimum: number, fresh: boolean, streak: number) {
  const t = s.treatment, c = s.control;
  const factors = {
    errorRegression: 25 * clamp(((t.errorRate ?? 0) - (c.errorRate ?? 0))/Math.max(0.01,p.maxErrorRegression)),
    latencyRegression: 20 * clamp(((t.p95 ?? 0) - (c.p95 ?? p.maxP95))/Math.max(1,c.p95 ?? p.maxP95)),
    exposure: 10 * clamp(exposure/100), recentIncidents: 10 * clamp(incidents/3),
    sampleUncertainty: 10 * (1-clamp(t.total/minimum)), freshness: fresh ? 0 : 10,
    consecutiveBreaches: 15 * clamp(streak/p.consecutive)
  };
  const score = Math.round(Object.values(factors).reduce((sum,n)=>sum+n,0));
  return {score, classification: score >= 75 ? "CRITICAL" : score >= 50 ? "HIGH" : score >= 25 ? "MEDIUM" : "LOW", factors};
}
