import { Router } from "express";
import { z } from "zod";
import { atomic,db,type Tx } from "../../../packages/database/src/client";
import { audit } from "../../../packages/database/src/events";
import { requireValue,conflict } from "../../../packages/shared/src/errors";
import { user,environment } from "./access";
import { id,page } from "./inputs";
export const incidents=Router();
const include={rollout:{include:{flag:true}},events:{orderBy:{createdAt:"asc"}}} as const;
async function scoped(tx:Tx,uid:string,iid:string,level:"Viewer"|"Developer") {
 const record=requireValue(await tx.incident.findUnique({where:{id:iid},include}),"Incident");
 const env=await environment(tx,uid,record.rollout.flag.environmentId,level);return {record,env};
}
incidents.get("/",async(req,res)=>{
 const u=await user(req),eid=id.parse(req.query.environmentId);await environment(db,u.id,eid);
 res.json(await db.incident.findMany({where:{rollout:{flag:{environmentId:eid}}},include,orderBy:{detectedAt:"desc"},...page.parse(req.query)}));
});
incidents.get("/:id",async(req,res)=>{
 const u=await user(req),{record:r}=await scoped(db,u.id,id.parse(req.params.id),"Viewer");
 if(req.query.format==="markdown")res.type("text/markdown").attachment("incident-"+r.id+".md").send([
   "# Incident "+r.id,"",r.rollout.flag.key+" · "+r.severity,"","Trigger: "+r.trigger,
   "Rollback: v"+r.previousVersion+" to v"+r.restoredVersion,"Recovery: "+r.recovery,"",
   ...r.events.map(e=>"- "+e.createdAt.toISOString()+" "+e.message)].join("\n"));
 else res.json(r);
});
incidents.post("/:id/:action",async(req,res)=>{
 const u=await user(req),action=z.enum(["acknowledge","resolve"]).parse(req.params.action);
 res.json(await atomic(async tx=>{
   const {record:r,env}=await scoped(tx,u.id,id.parse(req.params.id),"Developer");
   if(r.status==="RESOLVED" || (r.status!=="OPEN" && action==="acknowledge"))conflict("Incident already updated");
   const status=action==="resolve"?"RESOLVED":"ACKNOWLEDGED";
   await audit(tx,env.project.workspaceId,u.id,"incident."+action,r.id);
   return tx.incident.update({where:{id:r.id},data:{status,events:{create:{message:u.name+" marked incident "+status.toLowerCase()}}},include});
 }));
});
