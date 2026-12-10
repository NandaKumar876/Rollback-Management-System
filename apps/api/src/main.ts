import { app } from "./app";
import { db } from "../../../packages/database/src/client";
import { log } from "../../../packages/config/src/logger";

const port=Number(process.env.PORT??4000);
const server=app.listen(port,()=>log.info({port},"RMS API listening"));
server.requestTimeout=30000;
function stop() {
 server.close(async()=>{await db.$disconnect();process.exit(0);});
 setTimeout(()=>{server.closeAllConnections();},5000).unref();
}
process.once("SIGTERM",stop);
process.once("SIGINT",stop);
