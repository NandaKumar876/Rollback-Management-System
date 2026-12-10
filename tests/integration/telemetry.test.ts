import { expect,it } from "vitest";
import request from "supertest";
import { fixture } from "./fixture";
import { app } from "../../apps/api/src/app";
it("deduplicates batches and rejects invalid scope without partial inserts",async()=>{
 const f=await fixture();
 const event={eventId:"e1",projectId:f.project.id,environmentId:f.env.id,key:f.flag.key,version:1,rolloutId:null,success:true,latencyMs:40,cohort:"control",timestamp:new Date().toISOString()};
 const send=(events:unknown[])=>request(app).post("/api/v1/metrics").set("Authorization","Bearer "+f.key.secret).send({events});
 expect((await send([event,event]).expect(202)).body).toEqual({accepted:1,duplicates:1,stale:0});
 await send([{...event,eventId:"e2"},{...event,environmentId:"other"}]).expect(403);
 expect((await send([{...event,timestamp:"2000-01-01T00:00:00.000Z"}]).expect(202)).body.stale).toBe(1);
 await send([{...event,latencyMs:-10}]).expect(422);
 const metrics=(await f.a.get("/api/v1/metrics").query({environmentId:f.env.id}).expect(200)).body;
 expect(metrics.all.total).toBe(1);expect(metrics.all.p95).toBe(40);
});
