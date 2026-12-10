import type { Tx } from "./client";
import { snapshot } from "./configurations";
import { evaluate } from "../../shared/src/evaluate";
import type { Context } from "../../shared/src/targeting";
import { requireValue } from "../../shared/src/errors";

export async function decision(tx: Tx, environmentId: string, key: string, context: Context) {
  const flag = requireValue(await tx.featureFlag.findUnique({where:{environmentId_key:{environmentId,key}}}), "Flag");
  const config = await snapshot(tx,flag.id,flag.version);
  const enabled = evaluate(key,environmentId,config,context);
  return {key,enabled,version:flag.version,rolloutId:flag.activeRolloutId,cohort:enabled?"treatment":"control"};
}
