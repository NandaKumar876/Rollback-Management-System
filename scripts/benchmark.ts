import {cpus,totalmem,platform,release,tmpdir} from "node:os";
import path from "node:path";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {performance} from "node:perf_hooks";
const dir=mkdtempSync(path.join(tmpdir(),"rms-bench-"));
const file=path.join(dir,"bench.db");const sqlite=new DatabaseSync(file);
sqlite.exec(readFileSync("packages/database/migrations/sqlite/0001_initial.sql","utf8"));sqlite.close();
process.env.DATABASE_URL="file:"+file.replaceAll("\\","/");process.env.LOG_LEVEL="silent";
const {fixture}=await import("../tests/integration/fixture"),{app}=await import("../apps/api/src/app"),{db}=await import("../packages/database/src/client");
const {RMSClient}=await import("../packages/sdk/src/index");
const f=await fixture(),server=app.listen(0,"127.0.0.1");await new Promise<void>(r=>server.once("listening",r));
const addr=server.address();if(!addr||typeof addr==="string")throw Error("No port");
const sdk=new RMSClient({apiKey:f.key.secret,baseUrl:"http://127.0.0.1:"+addr.port,cacheTtlMs:0,retries:0});
try{
 const run=(i:number)=>sdk.evaluateMany([f.flag.key],{userId:"bench-"+i});
 for(let i=0;i<10;i++)await run(i);
 const count=250,times:number[]=[],begin=performance.now();
 for(let i=0;i<count;i++){const start=performance.now();await run(i);times.push(performance.now()-start);}
 const elapsed=performance.now()-begin;times.sort((a,b)=>a-b);
 console.log(JSON.stringify({cpu:cpus()[0].model,logicalCpus:cpus().length,ramGiB:Math.round(totalmem()/2**30),os:platform()+" "+release(),node:process.version,db:"SQLite",transport:"loopback HTTP; cache disabled; sequential",warmup:10,count,elapsedMs:Math.round(elapsed),requestsPerSecond:Math.round(count/(elapsed/1000)),p50ms:times[124],p95ms:times[237]},null,2));
}finally{await sdk.shutdown();await new Promise<void>(r=>server.close(()=>r()));await db.$disconnect();rmSync(dir,{recursive:true,force:true});}
