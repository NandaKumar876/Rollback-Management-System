import {spawn} from "node:child_process";
import {mkdtempSync,readFileSync} from "node:fs";
import path from "node:path";
import {DatabaseSync} from "node:sqlite";
import {tmpdir} from "node:os";
const file=path.join(mkdtempSync(path.join(tmpdir(),"rms-browser-")),"browser.db");
const sqlite=new DatabaseSync(file);sqlite.exec(readFileSync("packages/database/migrations/sqlite/0001_initial.sql","utf8"));sqlite.close();
const env={...process.env,PORT:"4017",DATABASE_URL:"file:"+file.replaceAll("\\","/"),WEB_ORIGIN:"http://127.0.0.1:3017",API_BASE_URL:"http://127.0.0.1:4017",WORKER_INTERVAL_MS:"200",LOG_LEVEL:"warn",NEXT_TELEMETRY_DISABLED:"1"};
const children=[["--import","tsx","apps/api/src/main.ts"],["--import","tsx","apps/worker/src/main.ts"],["node_modules/next/dist/bin/next","dev","apps/web","--webpack","--hostname","127.0.0.1","--port","3017"]].map(args=>spawn(process.execPath,args,{env,stdio:"inherit"}));
let stopping=false;function stop(code){if(stopping)return;stopping=true;for(const c of children)c.kill();process.exitCode=code;}
children.forEach(c=>c.once("exit",code=>stop(code??1)));
process.once("SIGTERM",()=>stop(0));process.once("SIGINT",()=>stop(0));
