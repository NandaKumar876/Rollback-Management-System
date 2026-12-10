import { setTimeout as delay } from "node:timers/promises";
import { db } from "../../../packages/database/src/client";
import { log } from "../../../packages/config/src/logger";
import { monitor } from "./monitor";

let running = true;
process.once("SIGTERM",()=>{running=false;});
process.once("SIGINT",()=>{running=false;});
let cleaned = 0;
const interval = Math.max(100,Number(process.env.WORKER_INTERVAL_MS)||1000);
while (running) {
  try {
    const now = new Date();
    const jobs = await db.workerJob.findMany({where:{dueAt:{lte:now}},orderBy:{dueAt:"asc"},take:50});
    for (const job of jobs) {
      try { await monitor(job.rolloutId); }
      catch(error) { log.error({err:error,job:job.id},"monitoring failed"); }
    }
    if (+now-cleaned > 3600000) {
      const days = Math.max(1,Number(process.env.METRIC_RETENTION_DAYS)||30);
      const cutoff = new Date(+now-days*86400000);
      await db.metricEvent.deleteMany({where:{timestamp:{lt:cutoff}}});
      await db.metricAggregate.deleteMany({where:{endedAt:{lt:cutoff}}});
      await db.session.deleteMany({where:{expiresAt:{lt:now}}});
      cleaned=+now;
    }
  } catch(error) { log.error({err:error},"worker poll failed"); }
  if (running) await delay(interval);
}
await db.$disconnect();
