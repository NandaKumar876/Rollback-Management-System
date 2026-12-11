import type { Tx } from "./client";
import { Prisma } from "@prisma/client";
import { snapshot, appendVersion } from "./configurations";
import { announce } from "./events";
import { rolloutInclude } from "./lifecycle";
import { canTransition } from "../../shared/src/states";
import { conflict, requireValue } from "../../shared/src/errors";
import { decision } from "./decisions";

export async function rollback(tx: Tx,id: string,actor: string,trigger: string,metrics: Prisma.InputJsonValue,disable=false) {
  const existing = await tx.incident.findUnique({where:{rolloutId:id}});
  if (existing) return existing;
  const r = requireValue(await tx.rollout.findUnique({where:{id},include:rolloutInclude}),"Rollout");
  if (!canTransition(r.state,"ROLLED_BACK")) conflict("Rollout cannot be restored in its current state");
  const now = new Date();
  const baseline = await snapshot(tx,r.flagId,r.baseline);
  const restored = await appendVersion(tx,r.flagId,r.configVersion,disable?{...baseline,enabled:false,exposure:0}:baseline,"Rollback: "+trigger,id);
  const guard = await tx.rollout.updateMany({where:{id,revision:r.revision},data:{state:"ROLLED_BACK",revision:{increment:1},cursorAt:now}});
  if (!guard.count) conflict("Concurrent rollback");
  await tx.featureFlag.update({where:{id:r.flagId},data:{activeRolloutId:null,healthyVersion:restored.version}});
  const probe = await decision(tx,r.flag.environmentId,r.flag.key,{userId:"rms-recovery-check"});
  if (probe.version !== restored.version) throw new Error("Restored version failed readback");
  const incident = await tx.incident.create({data:{rolloutId:id,severity:"HIGH",trigger,metrics,
    previousVersion:r.configVersion,restoredVersion:restored.version,events:{create:[
      {message:"Detected: "+trigger},{message:disable?"Disabled all exposure in configuration v"+restored.version:"Restored configuration v"+restored.version+" from v"+r.baseline},
      {message:"Verified evaluation readback. Awaiting fresh recovery traffic."}
    ]}}});
  const ws = r.flag.environment.project.workspaceId;
  await announce(tx,ws,actor,"rollout.rollback",id,"Restored "+r.flag.key+" to snapshot v"+r.baseline);
  await announce(tx,ws,actor,"incident.created",incident.id,"Incident opened for "+r.flag.key);
  await tx.workerJob.upsert({where:{rolloutId:id},create:{rolloutId:id,dueAt:now},update:{dueAt:now}});
  return incident;
}
