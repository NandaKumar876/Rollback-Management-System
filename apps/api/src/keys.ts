import { Router } from "express";
import { z } from "zod";
import { atomic, db, type Tx } from "../../../packages/database/src/client";
import { audit } from "../../../packages/database/src/events";
import { requireValue, conflict } from "../../../packages/shared/src/errors";
import { environment,user } from "./access";
import { digest,token } from "./crypto";
import { id,name,page } from "./inputs";
export const keys=Router();
const visible={id:true,name:true,environmentId:true,createdAt:true,revokedAt:true};
async function issue(tx:Tx,environmentId:string,name:string) {
  const secret="rms_"+token();
  const key=await tx.apiKey.create({data:{environmentId,name,digest:digest(secret)},select:visible});
  return {...key,secret};
}
keys.get("/",async(req,res)=>{
  const u=await user(req),eid=id.parse(req.query.environmentId);await environment(db,u.id,eid,"Admin");
  res.json(await db.apiKey.findMany({where:{environmentId:eid},select:visible,...page.parse(req.query)}));
});
keys.post("/",async(req,res)=>{
  const u=await user(req),input=z.object({environmentId:id,name}).parse(req.body);
  res.status(201).json(await atomic(async tx=>{const e=await environment(tx,u.id,input.environmentId,"Admin");
    const k=await issue(tx,e.id,input.name);await audit(tx,e.project.workspaceId,u.id,"key.create",k.id);return k;}));
});
keys.post("/:id/:action",async(req,res)=>{
  const u=await user(req),action=z.enum(["rotate","revoke"]).parse(req.params.action);
  res.json(await atomic(async tx=>{
    const k=requireValue(await tx.apiKey.findUnique({where:{id:id.parse(req.params.id)}}),"Key");
    const e=await environment(tx,u.id,k.environmentId,"Admin");
    if(k.revokedAt)conflict("Key already revoked");
    await tx.apiKey.update({where:{id:k.id},data:{revokedAt:new Date()}});
    await audit(tx,e.project.workspaceId,u.id,"key."+action,k.id);
    return action==="rotate"?issue(tx,k.environmentId,k.name):{revoked:true};
  }));
});
