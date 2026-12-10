import assert from "node:assert/strict";
import { fixture } from "../tests/integration/fixture";
import { db } from "../packages/database/src/client";
if(process.env.RMS_DATABASE_PROVIDER!=="postgresql" || !process.env.CI)throw Error("Run only in an isolated PostgreSQL CI database");
try{
 const f=await fixture();
 await f.a.post("/api/v1/rollouts/"+f.rollout.id+"/start").send({revision:0}).expect(200);
 const incident=(await f.a.post("/api/v1/rollouts/"+f.rollout.id+"/rollback").send({revision:1}).expect(200)).body;
 assert.equal(incident.restoredVersion,3);
 assert.equal(await db.incident.count({where:{rolloutId:f.rollout.id}}),1);
}finally{await db.$disconnect();}
