import { Router } from "express";
import { z } from "zod";
import { atomic,db } from "../../../packages/database/src/client";
import { audit } from "../../../packages/database/src/events";
import { policySchema } from "../../../packages/shared/src/health";
import { user,environment } from "./access";
import { id,name,page } from "./inputs";
export const policies=Router();
policies.get("/",async(req,res)=>{
 const u=await user(req),eid=id.parse(req.query.environmentId);await environment(db,u.id,eid);
 res.json(await db.rollbackPolicy.findMany({where:{environmentId:eid},...page.parse(req.query)}));
});
policies.post("/",async(req,res)=>{
 const u=await user(req),i=z.object({environmentId:id,name,rules:policySchema}).parse(req.body);
 res.status(201).json(await atomic(async tx=>{
   const e=await environment(tx,u.id,i.environmentId,"Developer");
   const p=await tx.rollbackPolicy.create({data:i});
   await audit(tx,e.project.workspaceId,u.id,"policy.create",p.id);return p;
 }));
});
