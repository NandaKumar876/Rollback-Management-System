import { Router } from "express";
import { z } from "zod";
import { atomic,db,type Tx } from "../../../packages/database/src/client";
import { audit } from "../../../packages/database/src/events";
import { rollback } from "../../../packages/database/src/rollback";
import { transition,rolloutInclude } from "../../../packages/database/src/lifecycle";
import { policySchema } from "../../../packages/shared/src/health";
import { conflict,requireValue } from "../../../packages/shared/src/errors";
import { scopedFlag } from "./flags";
import { environment,user } from "./access";
import { id,page } from "./inputs";
export const rollouts=Router();
const stages=z.array(z.object({exposure:z.number().positive().max(100),observeSeconds:z.number().int().min(1).max(604800),
  minSamples:z.number().int().min(1).max(1000000),autoPromote:z.boolean(),rules:z.record(z.string(),z.unknown()).optional()})).min(1).max(20)
  .refine(s=>s.every((v,i)=>i===0 || v.exposure>s[i-1].exposure),"Stage exposures must increase");
async function scoped(tx:Tx,uid:string,rid:string,level:"Viewer"|"Developer") {
 const r=requireValue(await tx.rollout.findUnique({where:{id:rid},include:rolloutInclude}),"Rollout");
 await environment(tx,uid,r.flag.environmentId,level);return r;
}
rollouts.get("/",async(req,res)=>{
 const u=await user(req),eid=id.parse(req.query.environmentId);await environment(db,u.id,eid);
 res.json(await db.rollout.findMany({where:{flag:{environmentId:eid}},include:{flag:true,stages:{orderBy:{position:"asc"}}},orderBy:{createdAt:"desc"},...page.parse(req.query)}));
});
rollouts.post("/",async(req,res)=>{
 const u=await user(req),i=z.object({flagId:id,policyId:id,stages}).parse(req.body);
 res.status(201).json(await atomic(async tx=>{
   const {flag,env}=await scopedFlag(tx,u.id,i.flagId,"Developer");
   const policy=requireValue(await tx.rollbackPolicy.findFirst({where:{id:i.policyId,environmentId:env.id}}),"Policy");
   const baseRules=policySchema.parse(policy.rules);
   const r=await tx.rollout.create({data:{flagId:flag.id,policyId:policy.id,baseline:flag.healthyVersion,configVersion:flag.version,
     stages:{create:i.stages.map((s,position)=>({...s,position,rules:policySchema.parse({...baseRules,...s.rules})}))}},include:{stages:true}});
   await audit(tx,env.project.workspaceId,u.id,"rollout.create",r.id);return r;
 }));
});
rollouts.get("/:id",async(req,res)=>{
 const u=await user(req),r=await scoped(db,u.id,id.parse(req.params.id),"Viewer");
 res.json({...r,windows:await db.metricAggregate.findMany({where:{rolloutId:r.id},orderBy:{endedAt:"desc"},...page.parse(req.query)})});
});
rollouts.post("/:id/:action",async(req,res)=>{
 const u=await user(req),action=z.enum(["start","schedule","pause","resume","cancel","promote","rollback"]).parse(req.params.action);
 const i=z.object({revision:z.number().int().nonnegative(),scheduledAt:action==="schedule"?z.iso.datetime():z.never().optional()}).parse(req.body);
 res.json(await atomic(async tx=>{
   const r=await scoped(tx,u.id,id.parse(req.params.id),"Developer");
   if(action==="rollback" && (r.state==="ROLLED_BACK"||r.revision===i.revision)) return rollback(tx,r.id,u.id,"Manual rollback",{});
   if(r.revision!==i.revision || action==="rollback")conflict("Refresh the rollout and retry");
   return transition(tx,r.id,i.revision,action,u.id,i.scheduledAt?new Date(i.scheduledAt):undefined);
 }));
});
