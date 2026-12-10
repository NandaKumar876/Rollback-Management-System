import { atomic, type Tx } from "../../../packages/database/src/client";
import { rolloutInclude, transition } from "../../../packages/database/src/lifecycle";
import { rollback } from "../../../packages/database/src/rollback";
import { announce } from "../../../packages/database/src/events";
import { cohorts } from "../../../packages/shared/src/statistics";
import { health, policySchema } from "../../../packages/shared/src/health";
import { risk } from "../../../packages/shared/src/risk";

async function evaluateJob(tx: Tx, id: string, now: Date) {
  const job = await tx.workerJob.findUnique({where:{rolloutId:id}});
  if (!job || job.dueAt > now) return;
  const r = await tx.rollout.findUniqueOrThrow({where:{id},include:{...rolloutInclude,incident:true}});
  const stage = r.stages[r.stage];
  const p = policySchema.parse(stage.rules);
  const workspace = r.flag.environment.project.workspaceId;
  const windowMs = p.windowSeconds*1000;
  const defer = (dueAt: Date) => tx.workerJob.update({where:{rolloutId:id},data:{dueAt,heartbeat:now}});
  if (r.state === "SCHEDULED") {
    await transition(tx,id,r.revision,"start","worker");
    return;
  }
  if (r.state === "ROLLED_BACK" && r.incident) {
    const start = new Date(Math.max(r.incident.rolledBackAt.getTime(),+now-windowMs));
    const rows = await tx.metricEvent.findMany({where:{flagId:r.flagId,version:r.incident.restoredVersion,timestamp:{gte:start,lte:now}}});
    const s = cohorts(rows,p.windowSeconds).all;
    const fresh = rows.some(row => +now - +row.timestamp <= p.freshnessSeconds*1000);
    if (fresh && s.total >= stage.minSamples && s.errorRate! <= p.maxErrorRate && s.p95! <= p.maxP95 && s.successRate! >= p.minSuccessRate) {
      await tx.incident.update({where:{id:r.incident.id},data:{recovery:"VERIFIED",events:{create:{message:"Fresh traffic on the restored version satisfies recovery thresholds."}}}});
      await announce(tx,workspace,"worker","recovery.verified",r.incident.id,"Recovery verified for "+r.flag.key);
      await tx.workerJob.delete({where:{rolloutId:id}});
    } else await defer(new Date(+now+windowMs));
    return;
  }
  if (!["RUNNING","HEALTHY"].includes(r.state)) {
    await tx.workerJob.delete({where:{rolloutId:id}});
    return;
  }
  // Anchor non-overlapping windows to the stage. Skip expired backlog after downtime.
  const anchor = r.cursorAt!.getTime();
  const elapsed = Math.floor((+now-anchor)/windowMs);
  if (elapsed < 1) { await defer(new Date(anchor+windowMs)); return; }
  const end = new Date(anchor+elapsed*windowMs);
  const rows = await tx.metricEvent.findMany({where:{rolloutId:id,version:r.configVersion,timestamp:{gte:new Date(+end-windowMs),lt:end}}});
  const stats = cohorts(rows,p.windowSeconds);
  const fresh = rows.some(row => row.cohort==="treatment" && +now - +row.timestamp <= p.freshnessSeconds*1000);
  const outcome = health(stats,p,stage.minSamples,fresh);
  const streak = outcome.decision==="UNHEALTHY" ? (elapsed===1?r.streak:0)+1 : 0;
  const recent = await tx.incident.count({where:{rollout:{flagId:r.flagId},detectedAt:{gte:new Date(+now-7*86400000)}}});
  const score = risk(stats,p,stage.exposure,recent,stage.minSamples,fresh,streak);
  await tx.metricAggregate.create({data:{rolloutId:id,version:r.configVersion,endedAt:end,snapshot:{...stats,risk:score},risk:score.score,decision:outcome.decision}});
  const healthy = outcome.decision==="HEALTHY" && +end - +r.startedAt! >= stage.observeSeconds*1000;
  await tx.rollout.update({where:{id,revision:r.revision},data:{cursorAt:end,streak,revision:{increment:1},state:healthy?"HEALTHY":"RUNNING"}});
  if (streak) await announce(tx,workspace,"worker","health.breached",id,outcome.reasons.join(", "));
  if (streak >= p.consecutive) {
    await rollback(tx,id,"worker",outcome.reasons.join(", "),{...stats,policy:p,streak});
    return;
  }
  if (healthy) {
    await tx.featureFlag.update({where:{id:r.flagId},data:{healthyVersion:r.configVersion}});
    if (stage.autoPromote) { await transition(tx,id,r.revision+1,"promote","worker"); return; }
  }
  await defer(new Date(+end+windowMs));
}

export const monitor = (id: string, now = new Date()) => atomic(tx=>evaluateJob(tx,id,now));
