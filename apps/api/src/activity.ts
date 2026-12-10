import { Router } from "express";
import { db } from "../../../packages/database/src/client";
import { user,member,sessionToken } from "./access";
import { digest } from "./crypto";
import { id,page } from "./inputs";
export const activity=Router();
for (const path of ["audit","notifications"] as const) activity.get("/"+path,async(req,res)=>{
  const u=await user(req),workspaceId=id.parse(req.query.workspaceId);await member(db,u.id,workspaceId);
  const args={where:{workspaceId},orderBy:{createdAt:"desc" as const},...page.parse(req.query)};
  res.json(path==="audit"?await db.auditLog.findMany(args):await db.notification.findMany(args));
});
activity.get("/events",async(req,res)=>{
  const u=await user(req),workspaceId=id.parse(req.query.workspaceId);
  await member(db,u.id,workspaceId);
  const sessionId=digest(sessionToken(req));
  let cursor=req.get("Last-Event-ID") || (await db.notification.findFirst({where:{workspaceId},orderBy:[{createdAt:"desc"},{id:"desc"}]}))?.id;
  res.set({"Content-Type":"text/event-stream","Cache-Control":"no-store","Connection":"keep-alive","X-Accel-Buffering":"no"}).flushHeaders();
  res.write("retry: 2000\n\n");
  let closed=false;
  res.once("close",()=>{closed=true;});
  while(!closed) {
    try {
      const session=await db.session.findUnique({where:{id:sessionId}});
      if(!session || +session.expiresAt<=Date.now())break;
      await member(db,u.id,workspaceId);
      const last=cursor?await db.notification.findFirst({where:{id:cursor,workspaceId}}):null;
      const rows=await db.notification.findMany({where:{workspaceId,...(last?{OR:[{createdAt:{gt:last.createdAt}},{createdAt:last.createdAt,id:{gt:last.id}}]}:{})},orderBy:[{createdAt:"asc"},{id:"asc"}],take:100});
      for(const row of rows){res.write("id: "+row.id+"\ndata: "+JSON.stringify(row)+"\n\n");cursor=row.id;}
      if(!rows.length)res.write(": heartbeat\n\n");
      await new Promise(resolve=>setTimeout(resolve,2000));
    } catch {break;}
  }
  res.end();
});
