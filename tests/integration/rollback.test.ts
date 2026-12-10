import { expect,it } from "vitest";
import request from "supertest";
import { fixture } from "./fixture";
import { app } from "../../apps/api/src/app";
import { monitor } from "../../apps/worker/src/monitor";
import { db } from "../../packages/database/src/client";
import { RMSClient } from "../../packages/sdk/src/index";
it("restores the last healthy stage, persists one incident, and verifies recovery",async()=>{
 const f=await fixture(),rid=f.rollout.id;
 const server=app.listen(0,"127.0.0.1");await new Promise<void>(r=>server.once("listening",r));
 const addr=server.address();if(!addr||typeof addr==="string")throw Error("Missing port");
 const sdk=new RMSClient({apiKey:f.key.secret,baseUrl:"http://127.0.0.1:"+addr.port,cacheTtlMs:0});
 try{
 const started=(await f.a.post("/api/v1/rollouts/"+rid+"/start").send({revision:0}).expect(200)).body;
 const start=Date.parse(started.cursorAt);
 await monitor(rid,new Date(start+2000));
 expect((await db.rollout.findUniqueOrThrow({where:{id:rid}})).streak).toBe(0);
 async function sample(at:number,version:number,success:boolean,rolloutId:string|null,count=2){
   // Seed timestamped samples through ingestion; the monitor clock advances independently.
   const raw=Array.from({length:count},(_,i)=>({eventId:[version,at,i].join("-"),projectId:f.project.id,environmentId:f.env.id,key:f.flag.key,version,rolloutId,
     success,latencyMs:success?50:1200,cohort:"treatment",timestamp:new Date(at).toISOString(),synthetic:true}));
   await request(app).post("/api/v1/metrics").set("Authorization","Bearer "+f.key.secret).send({events:raw}).expect(202);
 }
 await sample(start+2001,2,true,rid);await monitor(rid,new Date(start+4000));
 const good=await db.rollout.findUniqueOrThrow({where:{id:rid}});expect(good.state).toBe("HEALTHY");
 const promoted=(await f.a.post("/api/v1/rollouts/"+rid+"/promote").send({revision:good.revision}).expect(200)).body;
 const t=Date.parse(promoted.cursorAt);
 await sample(t+1,3,false,rid);await monitor(rid,new Date(t+2000));
 expect(await db.incident.count()).toBe(0);
 await sample(t+2001,3,false,rid);await Promise.allSettled([monitor(rid,new Date(t+4000)),monitor(rid,new Date(t+4000))]);
 const incident=await db.incident.findUniqueOrThrow({where:{rolloutId:rid}});
 expect(await db.incident.count()).toBe(1);
 const restored=await db.featureConfiguration.findFirstOrThrow({where:{flagId:f.flag.id,version:incident.restoredVersion}});
 expect(restored.exposure).toBe(10);
 const evaluated=await sdk.evaluateMany([f.flag.key],{userId:"unit"});
 expect(evaluated.values[0].version).toBe(restored.version);
 const manual=await f.a.post("/api/v1/rollouts/"+rid+"/rollback").send({revision:0}).expect(200);
 expect(manual.body.id).toBe(incident.id);
 const job=await db.workerJob.findUniqueOrThrow({where:{rolloutId:rid}});
 // A competing worker can already have checked recovery and scheduled the next poll.
 await new Promise(resolve=>setTimeout(resolve,Math.max(0,+job.dueAt-Date.now())));
 const at=Math.max(Date.now(),+incident.rolledBackAt+1);
 await sample(at,restored.version,true,null);await monitor(rid,new Date(at+10));
 expect((await db.incident.findUniqueOrThrow({where:{id:incident.id}})).recovery).toBe("VERIFIED");
 expect(await db.auditLog.count({where:{operation:"rollout.rollback",resource:rid}})).toBe(1);
 }finally{await sdk.shutdown();await new Promise<void>(r=>server.close(()=>r()));}
});
