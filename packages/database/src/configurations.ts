import type { Tx } from "./client";
import { conflict, requireValue } from "../../shared/src/errors";
import type { Configuration } from "../../shared/src/evaluate";

export async function snapshot(tx: Tx, flagId: string, version: number) {
  return requireValue(await tx.featureConfiguration.findUnique({
    where:{flagId_version:{flagId,version}}, include:{rules:{select:{field:true,value:true}}}
  }), "Configuration");
}

export async function appendVersion(tx: Tx, flagId: string, version: number, config: Configuration, reason: string, activeRolloutId: string | null) {
  const acquired = await tx.featureFlag.updateMany({
    where:{id:flagId,version,activeRolloutId}, data:{version:{increment:1}}
  });
  if (!acquired.count) conflict("Configuration changed or is owned by another rollout");
  return tx.featureConfiguration.create({data:{
    flagId,version:version+1,enabled:config.enabled,seed:config.seed,exposure:config.exposure,
    reason,rules:{create:config.rules.map(({field,value})=>({field,value}))}
  }});
}
