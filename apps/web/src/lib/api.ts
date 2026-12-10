export async function api<T>(path:string,body?:unknown,method?:string):Promise<T>{
 const res=await fetch("/api/v1/"+path,{method:method??(body===undefined?"GET":"POST"),credentials:"same-origin",cache:"no-store",
  headers:body!==undefined?{"Content-Type":"application/json"}:{},body:body!==undefined?JSON.stringify(body):undefined});
 if(!res.ok){const info=await res.json().catch(()=>null);throw new Error(info?.error?.message??"Request failed ("+res.status+")");}
 return res.status===204?undefined as T:res.json();
}
export interface Item {id:string;name:string}
export interface Space extends Item {createdAt:string}
export interface Env extends Item {projectId:string}
export interface Project extends Item {environments:Env[]}
export interface Profile extends Item {email:string}
export interface Rule {field:string;value:string}
export interface Config {version:number;enabled:boolean;exposure:number;seed:string;rules:Rule[];reason:string;createdAt:string}
export interface Flag extends Item {key:string;description:string;owner:string;tags:string[];version:number;configurations:Config[];configuration:Config}
export interface Stage {exposure:number;minSamples:number;observeSeconds:number;autoPromote:boolean}
export interface Window {endedAt:string;risk:number;decision:string;snapshot:{risk:{classification:string;factors:Record<string,number>}}}
export interface Rollout {id:string;flag:Flag;state:string;stage:number;revision:number;stages:Stage[];windows:Window[];configVersion:number;createdAt:string}
export interface Incident {id:string;status:string;recovery:string;severity:string;trigger:string;detectedAt:string;rolledBackAt:string;previousVersion:number;restoredVersion:number;rollout:Rollout;events:{id:string;message:string;createdAt:string}[]}
export interface Summary {total:number;success:number;failed:number;errorRate:number|null;successRate:number|null;p95:number|null;p50:number|null;p99:number|null;throughput:number}
export interface Metrics {all:Summary;control:Summary;treatment:Summary;synthetic:number;series:{at:string;all:Summary;control:Summary;treatment:Summary}[]}
export interface Activity {id:string;createdAt:string;actor:string;operation:string;resource:string;kind:string;message:string}
