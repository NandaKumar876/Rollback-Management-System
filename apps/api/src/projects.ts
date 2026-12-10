import { Router } from "express";
import { z } from "zod";
import { atomic,db,type Tx } from "../../../packages/database/src/client";
import { audit } from "../../../packages/database/src/events";
import { requireValue } from "../../../packages/shared/src/errors";
import { user,member } from "./access";
import { id,name,page } from "./inputs";
export const projects=Router();
projects.get("/projects",async(req,res)=>{
  const u=await user(req),workspaceId=id.parse(req.query.workspaceId);
  await member(db,u.id,workspaceId);
  res.json(await db.project.findMany({where:{workspaceId},include:{environments:true},orderBy:{name:"asc"},...page.parse(req.query)}));
});
projects.post("/projects",async(req,res)=>{
  const u=await user(req), input=z.object({workspaceId:id,name}).parse(req.body);
  res.status(201).json(await atomic(async tx=>{
    await member(tx,u.id,input.workspaceId,"Developer");const p=await tx.project.create({data:input});
    await audit(tx,input.workspaceId,u.id,"project.create",p.id);return p;
  }));
});
async function project(tx: Tx,id: string,userId: string,level: "Viewer"|"Developer") {
  const p=requireValue(await tx.project.findUnique({where:{id}}),"Project");
  await member(tx,userId,p.workspaceId,level);return p;
}
projects.get("/environments",async(req,res)=>{
  const u=await user(req),projectId=id.parse(req.query.projectId);await project(db,projectId,u.id,"Viewer");
  res.json(await db.environment.findMany({where:{projectId},orderBy:{name:"asc"},...page.parse(req.query)}));
});
projects.post("/environments",async(req,res)=>{
  const u=await user(req),input=z.object({projectId:id,name}).parse(req.body);
  res.status(201).json(await atomic(async tx=>{
    const p=await project(tx,input.projectId,u.id,"Developer");const e=await tx.environment.create({data:input});
    await audit(tx,p.workspaceId,u.id,"environment.create",e.id);return e;
  }));
});
