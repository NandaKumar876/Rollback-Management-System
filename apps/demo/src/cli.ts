import "dotenv/config";
import { randomUUID } from "node:crypto";
import { localUrl,runScenario,type DemoState } from "./scenario";
const base=localUrl(process.env.API_BASE_URL??"http://127.0.0.1:4000");
const account=await fetch(base+"/api/v1/auth/register",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},
 body:JSON.stringify({email:"demo-"+randomUUID()+"@example.test",password:randomUUID(),name:"CLI demo"})});
if(!account.ok)throw Error("Start the local RMS API before running the demo ("+account.status+")");
const cookie=account.headers.get("set-cookie")?.split(";")[0];if(!cookie)throw Error("No demo session issued");
const state:DemoState={status:"running",step:"Provisioning isolated checkout lab",requests:0};
const abort=new AbortController();process.once("SIGINT",()=>abort.abort());
const timer=setInterval(()=>console.log(state.step+" · "+state.requests+" synthetic requests"),2000);
try{await runScenario(base,cookie,state,{mode:"guided",volume:6,faultRate:1,latencyMs:260},abort.signal);
 if(!state.verified)throw Error("Recovery was not verified");state.status="complete";console.log(JSON.stringify(state,null,2));
}finally{clearInterval(timer);}
