import { Router } from "express";
import { z } from "zod";
import { atomic,db } from "../../../packages/database/src/client";
import { audit } from "../../../packages/database/src/events";
import { Fault, requireValue } from "../../../packages/shared/src/errors";
import { user,member } from "./access";
import { id,name,page,role } from "./inputs";
export const workspaces = Router();
workspaces.get("/workspaces",async(req,res)=>{
  const u=await user(req);
  res.json(await db.workspace.findMany({where:{members:{some:{userId:u.id}}},orderBy:{createdAt:"asc"},...page.parse(req.query)}));
});
workspaces.post("/workspaces",async(req,res)=>{
  const u=await user(req), label=name.parse(req.body.name);
  res.status(201).json(await atomic(async tx=>{
    const ws=await tx.workspace.create({data:{name:label,members:{create:{userId:u.id,role:"Admin"}}}});
    await audit(tx,ws.id,u.id,"workspace.create",ws.id);return ws;
  }));
});
workspaces.patch("/workspaces/:id",async(req,res)=>{
  const u=await user(req),ws=id.parse(req.params.id),label=name.parse(req.body.name);
  res.json(await atomic(async tx=>{await member(tx,u.id,ws,"Admin");await audit(tx,ws,u.id,"workspace.rename",ws);
    return tx.workspace.update({where:{id:ws},data:{name:label}});}));
});
workspaces.get("/workspaces/:id/members",async(req,res)=>{
  const u=await user(req),ws=id.parse(req.params.id);await member(db,u.id,ws);
  res.json(await db.workspaceMember.findMany({where:{workspaceId:ws},include:{user:{select:{email:true,name:true}}},...page.parse(req.query)}));
});
workspaces.post("/workspaces/:id/members",async(req,res)=>{
  const u=await user(req),ws=id.parse(req.params.id),input=z.object({email:z.email().transform(s=>s.toLowerCase()),role}).parse(req.body);
  res.status(201).json(await atomic(async tx=>{
    await member(tx,u.id,ws,"Admin");
    const target=requireValue(await tx.user.findUnique({where:{email:input.email}}),"Registered user");
    if(target.id===u.id) throw new Fault(409,"SELF_MEMBERSHIP","Cannot edit your own membership");
    await audit(tx,ws,u.id,"membership.set",target.id);
    return tx.workspaceMember.upsert({where:{workspaceId_userId:{workspaceId:ws,userId:target.id}},create:{workspaceId:ws,userId:target.id,role:input.role},update:{role:input.role}});
  }));
});
