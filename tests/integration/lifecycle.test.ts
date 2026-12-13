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

it("leaves an upcoming stage unstarted and retains its observation times on pause",async()=>{
 const f=await fixture(),base="/api/v1/rollouts/"+f.rollout.id;
 const scheduled=await f.a.post(base+"/schedule").send({revision:0,scheduledAt:new Date(Date.now()+60000).toISOString()}).expect(200);
 expect(scheduled.body).toMatchObject({startedAt:null,cursorAt:null});
 const started=await f.a.post(base+"/start").send({revision:1}).expect(200);
 expect(started.body.startedAt).toBeTruthy();
 const paused=await f.a.post(base+"/pause").send({revision:2}).expect(200);
 expect(paused.body).toMatchObject({startedAt:started.body.startedAt,cursorAt:started.body.cursorAt});
});

it("points future rollbacks at the baseline restored by cancellation",async()=>{
 const f=await fixture(),base="/api/v1/rollouts/"+f.rollout.id;
 await f.a.post(base+"/start").send({revision:0}).expect(200);
 const cancelled=await f.a.post(base+"/cancel").send({revision:1}).expect(200);
 const flag=await db.featureFlag.findUniqueOrThrow({where:{id:f.flag.id}});
 expect(flag.healthyVersion).toBe(cancelled.body.configVersion);
 expect(flag.healthyVersion).toBe(flag.version);
});

it("starts the next rollout with the kill switch snapshot as its baseline",async()=>{
 const f=await fixture();
 const disabled=await f.a.post("/api/v1/flags/"+f.flag.id+"/kill").send({version:f.flag.version}).expect(200);
 const next=await f.a.post("/api/v1/rollouts").send({flagId:f.flag.id,policyId:f.policy.id,
   stages:[{exposure:10,observeSeconds:2,minSamples:2,autoPromote:false}]}).expect(201);
 expect(disabled.body.enabled).toBe(false);
 expect(next.body.baseline).toBe(disabled.body.version);
});
