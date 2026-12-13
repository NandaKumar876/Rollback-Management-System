import { Router } from "express";
import { z } from "zod";
import { atomic,db } from "../../../packages/database/src/client";
import { Fault,requireValue } from "../../../packages/shared/src/errors";
import { cohorts } from "../../../packages/shared/src/statistics";
import { machine,environment,user } from "./access";
import { id,flagKey } from "./inputs";
export const metrics=Router();
const event=z.object({eventId:id,projectId:id,environmentId:id,key:flagKey,version:z.number().int().positive(),rolloutId:id.nullable(),
  success:z.boolean(),latencyMs:z.number().min(0).max(3600000),category:z.string().max(80).optional(),cohort:z.enum(["control","treatment"]),
  synthetic:z.boolean().default(false),timestamp:z.iso.datetime()});
metrics.post("/",async(req,res)=>{
  const batch=z.array(event).min(1).max(200).parse(req.body.events), now=Date.now();
  const cutoff=now-Math.max(1,Number(process.env.METRIC_RETENTION_DAYS)||30)*86400000;
  res.status(202).json(await atomic(async tx=>{
    const env=await machine(tx,req);let accepted=0,duplicates=0,stale=0;
    for(const e of batch) {
      if(e.environmentId!==env.id || e.projectId!==env.projectId)throw new Fault(403,"SCOPE","Telemetry scope mismatch");
      const timestamp=new Date(e.timestamp);
      if(+timestamp>now+5000)throw new Fault(422,"FUTURE_EVENT","Timestamp is in the future");
      if(+timestamp<cutoff){stale++;continue;}
      const flag=requireValue(await tx.featureFlag.findUnique({where:{environmentId_key:{environmentId:env.id,key:e.key}}}),"Flag");
      requireValue(await tx.featureConfiguration.findUnique({where:{flagId_version:{flagId:flag.id,version:e.version}}}),"Configuration");
      if(e.rolloutId)requireValue(await tx.rollout.findFirst({where:{id:e.rolloutId,flagId:flag.id}}),"Rollout");
      const prior=await tx.metricEvent.findUnique({where:{flagId_eventId:{flagId:flag.id,eventId:e.eventId}}});
      if(prior){duplicates++;continue;}
      await tx.metricEvent.create({data:{flagId:flag.id,eventId:e.eventId,version:e.version,rolloutId:e.rolloutId,success:e.success,
        latencyMs:e.latencyMs,category:e.category,cohort:e.cohort,synthetic:e.synthetic,timestamp}});
      accepted++;
    }
    return {accepted,duplicates,stale};
  }));
});
metrics.get("/",async(req,res)=>{
  const u=await user(req),eid=id.parse(req.query.environmentId);await environment(db,u.id,eid);
  const i=z.object({seconds:z.coerce.number().int().min(1).max(86400).default(300),end:z.iso.datetime().optional(),flagId:id.optional()}).parse(req.query);
  const end=i.end?new Date(i.end):new Date(),start=new Date(+end-i.seconds*1000);
  const rows=await db.metricEvent.findMany({where:{flag:{environmentId:eid},flagId:i.flagId,timestamp:{gte:start,lt:end}},select:{success:true,latencyMs:true,cohort:true,timestamp:true,synthetic:true},orderBy:{timestamp:"asc"},take:100001});
  if(rows.length>100000)throw new Fault(422,"WINDOW_TOO_LARGE","Choose a shorter time window");
  const width=i.seconds*1000/20;
  const buckets=Array.from({length:20},():typeof rows=>[]);
  for(const row of rows){
    const index=Math.floor((+row.timestamp-+start)/width);
    buckets[index].push(row);
  }
  const series=buckets.map((samples,index)=>({
    at:new Date(+start+index*width),...cohorts(samples,width/1000)
  }));
  res.json({start,end,...cohorts(rows,i.seconds),synthetic:rows.filter(row=>row.synthetic).length,series});
});
