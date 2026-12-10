import { expect,it } from "vitest";
import { risk } from "../../packages/shared/src/risk";
import { policySchema } from "../../packages/shared/src/health";
import { cohorts } from "../../packages/shared/src/statistics";
it("returns deterministic bounded scores with reconcilable factors",()=>{
 const s=cohorts([],10),p=policySchema.parse({});
 const result=risk(s,p,50,2,100,false,2);
 expect(result).toEqual(risk(s,p,50,2,100,false,2));
 expect(Math.round(Object.values(result.factors).reduce((a,b)=>a+b,0))).toBe(result.score);
 expect(result.score).toBeGreaterThanOrEqual(0);expect(result.score).toBeLessThanOrEqual(100);
});
