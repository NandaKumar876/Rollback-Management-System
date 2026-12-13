import { Router } from "express";
import { z } from "zod";
import { atomic,db,type Tx } from "../../../packages/database/src/client";
import { appendVersion,snapshot } from "../../../packages/database/src/configurations";
import { rollback } from "../../../packages/database/src/rollback";
import { audit } from "../../../packages/database/src/events";
import { conflict,requireValue } from "../../../packages/shared/src/errors";
import { environment,user } from "./access";
import { id,name,flagKey,configuration,page } from "./inputs";
export const flags=Router();
export async function scopedFlag(tx:Tx,userId:string,flagId:string,level:"Viewer"|"Developer"="Viewer") {
  const flag=requireValue(await tx.featureFlag.findUnique({where:{id:flagId}}),"Flag");
  const env=await environment(tx,userId,flag.environmentId,level);return {flag,env};
}
flags.get("/",async(req,res)=>{
  const u=await user(req),environmentId=id.parse(req.query.environmentId);await environment(db,u.id,environmentId);
  const q=z.string().max(100).default("").parse(req.query.q);
  res.json(await db.featureFlag.findMany({where:{environmentId,OR:[{key:{contains:q}},{name:{contains:q}}]},
    include:{configurations:{orderBy:{version:"desc"},take:1,include:{rules:true}}},orderBy:{key:"asc"},...page.parse(req.query)}));
});
flags.post("/",async(req,res)=>{
  const u=await user(req),i=z.object({environmentId:id,key:flagKey,name,description:z.string().max(2000).default(""),tags:z.array(name).max(20).default([]),owner:name.optional(),configuration:configuration.optional()}).parse(req.body);
  res.status(201).json(await atomic(async tx=>{
    const env=await environment(tx,u.id,i.environmentId,"Developer");
    const c=i.configuration??{enabled:false,exposure:0,seed:i.key,rules:[]};
    const flag=await tx.featureFlag.create({data:{environmentId:env.id,name:i.name,key:i.key,tags:i.tags,description:i.description,owner:i.owner??u.name,
      configurations:{create:{version:1,enabled:c.enabled,seed:c.seed,exposure:c.exposure,rules:{create:c.rules},reason:"Initial configuration"}}}});
    await audit(tx,env.project.workspaceId,u.id,"flag.create",flag.id);return flag;
  }));
});
flags.get("/:id",async(req,res)=>{
  const u=await user(req),{flag}=await scopedFlag(db,u.id,id.parse(req.params.id));
  res.json({...flag,configuration:await snapshot(db,flag.id,flag.version)});
});
flags.get("/:id/history",async(req,res)=>{
  const u=await user(req),{flag}=await scopedFlag(db,u.id,id.parse(req.params.id));
  res.json(await db.featureConfiguration.findMany({where:{flagId:flag.id},include:{rules:true},orderBy:{version:"desc"},...page.parse(req.query)}));
});
flags.post("/:id/:action",async(req,res)=>{
  const u=await user(req),action=z.enum(["configure","kill","restore"]).parse(req.params.action);
  const expected=z.number().int().positive().parse(req.body.version);
  res.json(await atomic(async tx=>{
    const {flag,env}=await scopedFlag(tx,u.id,id.parse(req.params.id),"Developer");
    if(flag.version!==expected)conflict("Flag version changed");
    if(flag.activeRolloutId && action==="kill") {
      const active=await tx.rollout.findUniqueOrThrow({where:{id:flag.activeRolloutId}});
      if(active.state==="SCHEDULED") {
        await tx.rollout.update({where:{id:active.id},data:{state:"FAILED",revision:{increment:1}}});
        await tx.workerJob.deleteMany({where:{rolloutId:active.id}});
        await tx.featureFlag.update({where:{id:flag.id},data:{activeRolloutId:null}});
      } else {
        const incident=await rollback(tx,active.id,u.id,"Emergency kill switch",{},true);
        await audit(tx,env.project.workspaceId,u.id,"flag.kill",flag.id);
        return snapshot(tx,flag.id,incident.restoredVersion);
      }
    } else if (flag.activeRolloutId) conflict("Finish the active rollout first");
    const current=await tx.featureFlag.findUniqueOrThrow({where:{id:flag.id}});
    const config=action==="configure"?configuration.parse(req.body.configuration):
      action==="kill"?{...(await snapshot(tx,flag.id,current.version)),enabled:false,exposure:0}:
      await snapshot(tx,flag.id,z.number().int().positive().parse(req.body.restoreVersion));
    const result=await appendVersion(tx,flag.id,current.version,config,action,null);
    if(action==="kill")await tx.featureFlag.update({where:{id:flag.id},data:{healthyVersion:result.version}});
    await audit(tx,env.project.workspaceId,u.id,"flag."+action,flag.id);return result;
  }));
});
