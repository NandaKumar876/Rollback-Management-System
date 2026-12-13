import { randomUUID } from "node:crypto";
import { Transport } from "./transport.js";
import { Batch } from "./batch.js";
import { Cache } from "./cache.js";
import type {ClientOptions,EvaluationContext,Decision,Evaluation} from "./types.js";
export type * from "./types.js";

export class RMSClient {
  private transport:Transport;
  private cache:Cache<Evaluation>;
  private batch:Batch;
  private generation=0;
  private pending=new Map<string,Promise<Evaluation>>();
  constructor(options:ClientOptions){
    for(const key of ["retries","timeoutMs","cacheTtlMs","maxCacheEntries","flushIntervalMs"] as const){
      const value=options[key];
      if(value!==undefined && !Number.isSafeInteger(value))throw new RangeError(key+" must be a finite integer");
    }
    this.transport=new Transport(options);
    this.cache=new Cache(options.cacheTtlMs??1000,options.maxCacheEntries??512);
    this.batch=new Batch(this.transport,options.flushIntervalMs??2000);
  }
  async evaluateMany(keys:string[],context:EvaluationContext):Promise<Evaluation>{
    const cacheKey=JSON.stringify([keys,context]);
    const hit=this.cache.get(cacheKey);
    if(hit)return structuredClone(hit);
    let request=this.pending.get(cacheKey);
    if(!request){
      request=this.fetchEvaluation(cacheKey,keys,context).finally(()=>{
        if(this.pending.get(cacheKey)===request)this.pending.delete(cacheKey);
      });
      this.pending.set(cacheKey,request);
    }
    return structuredClone(await request);
  }
  private async fetchEvaluation(cacheKey:string,keys:string[],context:EvaluationContext){
    const generation=this.generation;
    const start=Date.now();
    const result=await this.transport.post<Evaluation>("evaluate",{keys,context});
    if(!result || typeof result.environmentId!=="string" || !result.environmentId ||
       typeof result.projectId!=="string" || !result.projectId || !Array.isArray(result.values) ||
       result.values.some(v=>!v || typeof v.key!=="string" || typeof v.enabled!=="boolean" ||
         !Number.isSafeInteger(v.version) || v.version<1 || (v.rolloutId!==null && typeof v.rolloutId!=="string") ||
         (v.cohort!=="control" && v.cohort!=="treatment")))throw Error("Invalid RMS evaluation");
    if(generation===this.generation)this.cache.set(cacheKey,structuredClone(result),start);
    return result;
  }
  async isEnabled(key:string,context:EvaluationContext,fallback=false){
    try{return (await this.evaluateMany([key],context)).values.find(v=>v.key===key)?.enabled??fallback;}
    catch{return fallback;}
  }
  report(scope:Pick<Evaluation,"environmentId"|"projectId">,decision:Decision,outcome:{success:boolean;latencyMs:number;category?:string;synthetic?:boolean}){
    if(!Number.isFinite(outcome.latencyMs) || outcome.latencyMs<0 || outcome.latencyMs>3600000 ||
       (outcome.category?.length??0)>80)return false;
    return this.batch.add({...decision,environmentId:scope.environmentId,projectId:scope.projectId,...outcome,eventId:randomUUID(),timestamp:new Date().toISOString()});
  }
  refresh(){this.generation++;this.pending.clear();this.cache.clear();}
  flush(){return this.batch.flush();}
  async shutdown(){this.refresh();await this.batch.close();}
}
