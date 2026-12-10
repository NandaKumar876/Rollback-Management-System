import {performance} from "node:perf_hooks";
import {setTimeout as delay} from "node:timers/promises";
import type { RMSClient } from "../../../packages/sdk/src/index";
export interface Traffic {faultRate:number;latencyMs:number;volume:number;mode:"guided"|"healthy"|"faulty"|"latency"}
export async function checkout(client:RMSClient,userId:string,affected:boolean,faultRate:number,extraLatency:number){
 const scope=await client.evaluateMany(["new-checkout"],{userId});
 const d=scope.values[0];
 const exposed=d.enabled&&affected;
 const start=performance.now();
 await delay(8+(exposed?extraLatency:0));
 const success=!(exposed&&Math.random()<faultRate);
 const latencyMs=Math.round(performance.now()-start);
 if(!client.report(scope,d,{success,latencyMs,synthetic:true,category:success?undefined:"synthetic-checkout-error"}))throw Error("Synthetic telemetry queue is full");
 return {checkout:d.enabled?"experimental":"legacy",success,latencyMs,version:d.version};
}
