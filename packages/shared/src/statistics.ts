export interface Sample { success: boolean; latencyMs: number; cohort: string }

export function nearestRank(sorted: number[], percentile: number) {
  if (!sorted.length) return null;
  return sorted[Math.max(0, Math.ceil(percentile / 100 * sorted.length) - 1)];
}

export function summarize(samples: Sample[], seconds: number) {
  const total = samples.length;
  const success = samples.filter(s => s.success).length;
  const latencies = samples.map(s => s.latencyMs).sort((a,b) => a-b);
  return {
    total, success, failed: total - success,
    errorRate: total ? (total-success)/total : null, successRate: total ? success/total : null,
    mean: total ? latencies.reduce((sum, n) => sum+n, 0)/total : null,
    p50: nearestRank(latencies, 50), p95: nearestRank(latencies, 95),
    p99: nearestRank(latencies, 99), throughput: total/seconds
  };
}

export function cohorts(samples: Sample[], seconds: number) {
  return {
    all: summarize(samples,seconds),
    control: summarize(samples.filter(s => s.cohort === "control"),seconds),
    treatment: summarize(samples.filter(s => s.cohort === "treatment"),seconds)
  };
}
