import { expect,it } from "vitest";
import { fixture } from "./fixture";
import { db } from "../../packages/database/src/client";

it("inherits unmodified environment thresholds in a stage override",async()=>{
 const f=await fixture();
 const stage={exposure:10,observeSeconds:5,minSamples:3,autoPromote:false,rules:{maxP95:100}};
 const result=await f.a.post("/api/v1/rollouts").send({flagId:f.flag.id,policyId:f.policy.id,stages:[stage]}).expect(201);
 expect(result.body.stages[0].rules).toMatchObject({maxP95:100,windowSeconds:2,consecutive:2});
});

it("rejects a start payload that would postpone its monitoring job",async()=>{
 const f=await fixture();
 const base="/api/v1/rollouts/"+f.rollout.id;
 await f.a.post(base+"/start").send({revision:0,scheduledAt:new Date(Date.now()+3600000).toISOString()}).expect(422);
 const result=await f.a.post(base+"/start").send({revision:0}).expect(200);
 expect(result.body.state).toBe("RUNNING");
});
