import type { Tx } from "./client";
import { appendVersion, snapshot } from "./configurations";
import { announce } from "./events";
import { conflict, requireValue } from "../../shared/src/errors";
import { canTransition, type State } from "../../shared/src/states";

export const rolloutInclude = {flag:{include:{environment:{include:{project:true}}}}, stages:{orderBy:{position:"asc"}}, policy:true} as const;

export async function transition(tx: Tx, id: string, revision: number, action: "start"|"schedule"|"pause"|"resume"|"cancel"|"promote", actor: string, scheduledAt?: Date) {
  const r = requireValue(await tx.rollout.findUnique({where:{id},include:rolloutInclude}),"Rollout");
  if (r.revision !== revision) conflict("Rollout was modified");
  const now = new Date();
  const promote = action === "promote";
  if (promote && r.state !== "HEALTHY") conflict("Promotion requires a verified healthy stage");
  const stage = r.stage + (promote ? 1 : 0);
  const next: State = action === "schedule" ? "SCHEDULED" : action === "pause" ? "PAUSED" :
    action === "cancel" ? "FAILED" : stage === r.stages.length ? "COMPLETED" : "RUNNING";
  const allowed = {start:["SCHEDULED","DRAFT"],schedule:["DRAFT"],pause:["RUNNING","HEALTHY"],resume:["PAUSED"],cancel:["DRAFT","SCHEDULED","RUNNING","HEALTHY","PAUSED"],promote:["HEALTHY"]};
  if (!allowed[action].includes(r.state) || !canTransition(r.state,next)) conflict("Invalid rollout transition");
  if (action === "schedule" && (!scheduledAt || scheduledAt <= now)) conflict("Schedule must be in the future");
  let version = r.configVersion;
  let baseline = r.baseline;
  if (action === "start" || action === "schedule") {
    if (r.flag.version !== r.configVersion) conflict("Flag changed after rollout creation");
    const acquired = await tx.featureFlag.updateMany({where:{id:r.flagId,version:r.configVersion,activeRolloutId:r.state==="SCHEDULED"?id:null},data:{activeRolloutId:id}});
    if (!acquired.count) conflict("Another rollout owns the flag");
  }
  if (action === "start" || (promote && next === "RUNNING")) {
    if (promote) baseline = r.configVersion;
    const previous = await snapshot(tx,r.flagId,r.flag.version);
    version = (await appendVersion(tx,r.flagId,r.flag.version,{...previous, enabled:true,exposure:r.stages[stage].exposure},"Stage "+(stage+1),id)).version;
  }
  if (next === "COMPLETED" || action === "cancel") {
    const restoreBaseline = action === "cancel" && r.flag.activeRolloutId === id && !["DRAFT","SCHEDULED"].includes(r.state);
    if (restoreBaseline)
      version = (await appendVersion(tx,r.flagId,r.flag.version,await snapshot(tx,r.flagId,r.baseline),"Cancel rollout",id)).version;
    await tx.featureFlag.updateMany({where:{id:r.flagId,activeRolloutId:id},data:{activeRolloutId:null,healthyVersion:restoreBaseline?version:undefined}});
  }
  const result = await tx.rollout.updateMany({where:{id,revision},data:{
    stage:Math.min(stage,r.stages.length-1),state:next,revision:{increment:1},baseline,configVersion:version,
    streak:0,scheduledAt,startedAt:next==="RUNNING"?now:undefined,cursorAt:next==="RUNNING"?now:undefined
  }});
  if (!result.count) conflict("Concurrent rollout update");
  if (["RUNNING","SCHEDULED"].includes(next)) await tx.workerJob.upsert({where:{rolloutId:id},
    create:{rolloutId:id,dueAt:scheduledAt??now},update:{dueAt:scheduledAt??now}});
  else await tx.workerJob.deleteMany({where:{rolloutId:id}});
  await announce(tx,r.flag.environment.project.workspaceId,actor,"rollout."+action,id,"Rollout "+action+" · "+r.flag.key);
  return tx.rollout.findUniqueOrThrow({where:{id}});
}
