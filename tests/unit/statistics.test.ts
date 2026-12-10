import { expect,it } from "vitest";
import { cohorts,nearestRank } from "../../packages/shared/src/statistics";
it("computes nearest-rank percentiles, rates and throughput",()=>{
 const rows=Array.from({length:100},(_,i)=>({success:i<90,latencyMs:i+1,cohort:i%2?"treatment":"control"}));
 const stats=cohorts(rows,10);
 expect(stats.all).toEqual({total:100,success:90,failed:10,errorRate:0.1,successRate:0.9,mean:50.5,p50:50,p95:95,p99:99,throughput:10});
 expect(stats.control.total).toBe(50);
 expect(nearestRank([],95)).toBeNull();
});
