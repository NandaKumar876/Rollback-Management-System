import { Router } from "express";
import { z } from "zod";
import { atomic } from "../../../packages/database/src/client";
import { decision } from "../../../packages/database/src/decisions";
import { context, flagKey } from "./inputs";
import { machine } from "./access";
export const evaluations=Router();
evaluations.post("/",async(req,res)=>{
  const i=z.object({keys:z.array(flagKey).min(1).max(100),context}).parse(req.body);
  res.json(await atomic(async tx=>{
    const env=await machine(tx,req);
    const values=[];
    for(const key of new Set(i.keys))values.push(await decision(tx,env.id,key,i.context));
    return {environmentId:env.id,projectId:env.projectId,values};
  }));
});
