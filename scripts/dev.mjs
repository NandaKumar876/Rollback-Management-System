import {spawn} from "node:child_process";
import "dotenv/config";
const children=[
 ["--import","tsx","apps/api/src/main.ts"],["--import","tsx","apps/worker/src/main.ts"],
 ["node_modules/next/dist/bin/next","dev","apps/web","-p","3000"]
].map(args=>spawn(process.execPath,args,{stdio:"inherit"}));
let stopping=false;
function stop(status) {
 if(stopping)return;
 stopping=true;
 for(const c of children)if(c.exitCode===null)c.kill();
 process.exitCode=status;
}
children.forEach(c=>c.on("exit",code=>stop(code??1)));
process.once("SIGINT",()=>stop(0));
process.once("SIGTERM",()=>stop(0));
