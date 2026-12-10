import { spawnSync } from "node:child_process";
import { mkdirSync, existsSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import path from "node:path";
import "dotenv/config";

const root=process.cwd();
const state=path.resolve(root,".rms");
mkdirSync(state,{recursive:true});
const provider=process.env.RMS_DATABASE_PROVIDER ?? "sqlite";
if (!["sqlite","postgresql"].includes(provider)) throw Error("Unknown RMS_DATABASE_PROVIDER");
if (provider==="postgresql" && !process.env.DATABASE_URL) throw Error("PostgreSQL requires DATABASE_URL");
const url=process.env.DATABASE_URL ?? "file:"+path.join(state,"rms.db").replaceAll("\\","/");
if (!existsSync(".env") && provider==="sqlite" && !process.env.DATABASE_URL)
  writeFileSync(".env","DATABASE_URL="+url+"\nRMS_DATABASE_PROVIDER=sqlite\n",{flag:"wx"});
const folder=path.join(state,provider);
mkdirSync(folder,{recursive:true});
const schema=path.join(folder,"schema.prisma");
const source=readFileSync("packages/database/prisma/schema.prisma","utf8");
writeFileSync(schema,source.replace('provider = "sqlite"','provider = "'+provider+'"'));
const migration=path.join(folder,"migrations","0001_initial");
mkdirSync(migration,{recursive:true});
copyFileSync("packages/database/migrations/"+provider+"/0001_initial.sql",path.join(migration,"migration.sql"));
writeFileSync(path.join(folder,"migrations","migration_lock.toml"),'provider = "'+provider+'"\n');
for (const args of [["generate"],["migrate","deploy"]]) {
  const r=spawnSync(process.execPath,["node_modules/prisma/build/index.js",...args,"--schema",schema],{
    stdio:"inherit",env:{...process.env,DATABASE_URL:url}
  });
  if(r.status!==0) process.exit(r.status??1);
}
