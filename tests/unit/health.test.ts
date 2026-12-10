import { expect,it } from "vitest";
import { health,policySchema } from "../../packages/shared/src/health";
import { cohorts } from "../../packages/shared/src/statistics";
const stats=cohorts([{success:false,latencyMs:1000,cohort:"treatment"},{success:true,latencyMs:10,cohort:"control"}],1);
it("suppresses decisions without sufficient fresh evidence",()=>{
 const p=policySchema.parse({});
 expect(health(stats,p,1,false).decision).toBe("INSUFFICIENT");
 expect(health(stats,p,2,true).decision).toBe("INSUFFICIENT");
 expect(health(stats,p,1,true).reasons).toHaveLength(4);
});
