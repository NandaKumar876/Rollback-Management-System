import { setTimeout as delay } from "node:timers/promises";
import { RMSClient } from "../../../packages/sdk/src/index";
import { bucket } from "../../../packages/shared/src/bucket";
import { checkout,type Traffic } from "./checkout";
export interface DemoState {status:string;step:string;requests:number;workspaceId?:string;environmentId?:string;rolloutId?:string;incidentId?:string;restoredVersion?:number;verified?:boolean;error?:string}
export function localUrl(raw:string){
 const u=new URL(raw);if(!["localhost","127.0.0.1","[::1]"].includes(u.hostname)||!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error("Demo requires a loopback RMS endpoint");return u.origin;
}
export function sessionApi(base:string,cookie:string){
 const origin=localUrl(base);
 return async function call<T>(path:string,data?:unknown):Promise<T>{
  const r=await fetch(origin+"/api/v1/"+path,{method:data===undefined?"GET":"POST",redirect:"error",signal:AbortSignal.timeout(10000),
   headers:{cookie,"content-type":"application/json"},body:data===undefined?undefined:JSON.stringify(data)});
  if(!r.ok)throw Error(path+" failed ("+r.status+"): "+(await r.text()).slice(0,200));return r.json() as Promise<T>;
 };
}
type Resource={id:string};
export async function runScenario(base:string,cookie:string,state:DemoState,options:Traffic,signal:AbortSignal){
 const api=sessionApi(base,cookie), key="new-checkout";
 const ws=await api<Resource>("workspaces",{name:"Checkout lab "+new Date().toISOString()});state.workspaceId=ws.id;
 const project=await api<Resource>("projects",{workspaceId:ws.id,name:"Sample store"});
 const env=await api<Resource>("environments",{projectId:project.id,name:"synthetic"});state.environmentId=env.id;
 const flag=await api<Resource>("flags",{environmentId:env.id,name:"New checkout",key});
 const policy=await api<Resource>("policies",{environmentId:env.id,name:"Checkout health",rules:{windowSeconds:3,freshnessSeconds:8,consecutive:2,maxP95:200}});
 const stage={observeSeconds:3,minSamples:1,autoPromote:false};
 const rollout=await api<Resource>("rollouts",{flagId:flag.id,policyId:policy.id,stages:[{...stage,exposure:10},{...stage,exposure:25}]});state.rolloutId=rollout.id;
 const credential=await api<Resource&{secret:string}>("api-keys",{environmentId:env.id,name:"Temporary synthetic traffic"});
 const sdk=new RMSClient({baseUrl:localUrl(base),apiKey:credential.secret,cacheTtlMs:500});
 const users=["","",""];
 for(let i=0;users.some(v=>!v)&&i<10000;i++){const uid="synthetic-"+i,n=bucket(key,env.id,key,uid);const group=n<10?0:n<25?1:2;if(!users[group])users[group]=uid;}
 if(users.some(v=>!v))throw Error("Could not allocate synthetic cohorts");
 try{
  await api("rollouts/"+rollout.id+"/start",{revision:0});
  state.step="Observing healthy 10% exposure";let promoted=false;
  const deadline=Date.now()+180000;
  while(!signal.aborted && Date.now()<deadline){
   const r=await api<{state:string;revision:number;configVersion:number}>("rollouts/"+rollout.id);
   if(r.state==="HEALTHY"&&!promoted){
    try{await api("rollouts/"+rollout.id+"/promote",{revision:r.revision});}
    catch(e){if((e as Error).message.includes("(409)"))continue;throw e;}
    promoted=true;state.step="Observing 25% exposure";sdk.refresh();
   }
   const faults=promoted && options.mode!=="healthy";
   const latency=faults && ["guided","latency"].includes(options.mode)?options.latencyMs:0;
   const errors=faults && options.mode!=="latency"?options.faultRate:0;
   await Promise.all(Array.from({length:options.volume},async(_,index)=>{
    const group=(state.requests+index)%3;
    await checkout(sdk,users[group],group===1,errors,latency);
   }));state.requests+=options.volume;
   await sdk.flush();
   if(r.state==="ROLLED_BACK"){
    state.step="Verifying restored checkout traffic";
    const list=await api<{id:string;restoredVersion:number;recovery:string}[]>("incidents?environmentId="+env.id);
    const incident=list[0];
    if(incident){state.incidentId=incident.id;state.restoredVersion=incident.restoredVersion;
     const got=(await sdk.evaluateMany([key],{userId:users[1]})).values[0];
     if(incident.recovery==="VERIFIED" && !got.enabled && got.version===incident.restoredVersion){
      state.verified=true;state.step="SDK and worker verified recovery";return;
     }
    }
   }
   if(promoted && options.mode==="healthy" && r.state==="HEALTHY"){state.step="Healthy 25% stage verified";return;}
   await delay(300,undefined,{signal});
  }
  if(!signal.aborted)throw Error("Demo timed out waiting for worker evidence");
 }finally{try{await sdk.shutdown();}finally{await api("api-keys/"+credential.id+"/revoke",{});}}
}
