import { Router } from "express";
import { z } from "zod";
import { runScenario,type DemoState } from "../../demo/src/scenario";
import { user,sessionToken,COOKIE,member } from "./access";
import { atomic } from "../../../packages/database/src/client";
import { conflict,Fault } from "../../../packages/shared/src/errors";
const runs=new Map<string,{state:DemoState;abort:AbortController;options:z.infer<typeof input>}>();
const input=z.object({volume:z.number().int().min(1).max(30).default(6),mode:z.enum(["guided","healthy","faulty","latency"]).default("guided"),
 faultRate:z.number().min(0).max(1).default(1),latencyMs:z.number().int().min(0).max(2000).default(260)});
export const playground=Router();
playground.use((_req,_res,next)=>process.env.NODE_ENV==="production"&&process.env.RMS_ENABLE_DEMO!=="true"?next(new Fault(403,"DEMO_DISABLED","The demo is disabled on this host")):next());
playground.get("/",async(req,res)=>{const u=await user(req);res.json(runs.get(u.id)?.state??{status:"idle",requests:0,step:"Ready"});});
playground.post("/start",async(req,res)=>{
 const u=await user(req),opts=input.parse(req.body);
 if(runs.get(u.id)?.state.status==="running")conflict("A demo is already running");
 if(runs.size>=100&&!runs.has(u.id))conflict("Demo capacity reached");
 const state:DemoState={status:"running",requests:0,step:"Provisioning isolated checkout lab"},abort=new AbortController();
 runs.set(u.id,{state,abort,options:opts});
 const base=process.env.RMS_DEMO_API_URL??("http://127.0.0.1:"+(process.env.PORT??4000));
 void runScenario(base,COOKIE+"="+sessionToken(req),state,opts,abort.signal).then(()=>{state.status=abort.signal.aborted?"stopped":"complete";})
  .catch((err:Error)=>{state.status=abort.signal.aborted?"stopped":"failed";if(!abort.signal.aborted)state.error=err.message;});
 res.status(202).json(state);
});
playground.post("/stop",async(req,res)=>{const u=await user(req);runs.get(u.id)?.abort.abort();res.json({stopping:true});});
playground.post("/traffic",async(req,res)=>{const u=await user(req),r=runs.get(u.id);if(!r||r.state.status!=="running")conflict("No active traffic");
 Object.assign(r.options,input.parse(req.body));res.json(r.options);});
playground.post("/reset",async(req,res)=>{
 const u=await user(req),run=runs.get(u.id);
 if(run?.state.status==="running")conflict("Stop traffic before resetting the demo");
 const ws=run?.state.workspaceId;
 if(ws)await atomic(async tx=>{
  await member(tx,u.id,ws,"Admin");
  await tx.metricEvent.deleteMany({where:{flag:{environment:{project:{workspaceId:ws}}}}});
  await tx.rollout.deleteMany({where:{flag:{environment:{project:{workspaceId:ws}}}}});
  await tx.workspace.delete({where:{id:ws}});
 });
 runs.delete(u.id);res.json({reset:true});
});
