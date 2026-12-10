import "dotenv/config";
import express from "express";
import {z} from "zod";
import {RMSClient} from "../../../packages/sdk/src/index";
import {checkout} from "./checkout";
import {localUrl} from "./scenario";
const key=process.env.RMS_API_KEY;if(!key)throw Error("Set RMS_API_KEY to a local demo environment key");
const client=new RMSClient({apiKey:key,baseUrl:localUrl(process.env.API_BASE_URL??"http://127.0.0.1:4000")});
const app=express();app.disable("x-powered-by");app.use(express.urlencoded({extended:false,limit:"2kb"}));
app.get("/",(_req,res)=>res.type("html").send(`<!doctype html><html lang="en"><meta charset="utf-8"><title>RMS checkout lab</title><style>body{max-width:640px;margin:8vh auto;padding:1rem;font:18px system-ui;background:#121713;color:#e8f3e9}label{display:block;margin:1rem 0}button,input{font:inherit;padding:.5rem}</style><main><h1>Checkout lab</h1><p>Test order · Canvas tote · $18</p><p>This checkout simulates a purchase and reports the outcome to the local RMS environment.</p><form method="post" action="/checkout"><label>Synthetic customer ID <input name="user" required maxlength="80" value="shopper-1"></label><button>Place test order</button></form></main></html>`));
app.post("/checkout",async(req,res)=>{
 const user=z.string().min(1).max(80).parse(req.body.user);
 const result=await checkout(client,user,true,Math.min(1,Math.max(0,Number(process.env.DEMO_ERROR_RATE)||0)),Math.min(2000,Math.max(0,Number(process.env.DEMO_LATENCY_MS)||0)));
 await client.flush();res.type("html").send(`<!doctype html><html lang="en"><title>Test order result</title><main><h1>${result.success?"Test order confirmed":"Test checkout failed"}</h1><p>${result.checkout} checkout · v${result.version} · ${result.latencyMs} ms</p><a href="/">Return to store</a></main></html>`);
});
const port=Number(process.env.DEMO_PORT??4100);
const server=app.listen(port,"127.0.0.1",()=>console.log("Synthetic store http://127.0.0.1:"+port));
const close=()=>server.close(()=>{void client.shutdown();});
process.once("SIGINT",close);process.once("SIGTERM",close);
