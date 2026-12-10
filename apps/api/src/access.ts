import type { Request } from "express";
import { db, type Tx } from "../../../packages/database/src/client";
import { Fault, requireValue } from "../../../packages/shared/src/errors";
import { digest } from "./crypto";
export const COOKIE = "rms_session";
export function sessionToken(req: Request) {
  return req.headers.cookie?.split(";").map(s=>s.trim()).find(s=>s.startsWith(COOKIE+"="))?.slice(COOKIE.length+1) ?? "";
}
export async function user(req: Request) {
  const session = await db.session.findUnique({where:{id:digest(sessionToken(req))},include:{user:{select:{id:true,email:true,name:true}}}});
  if (!session || session.expiresAt <= new Date()) throw new Fault(401,"SESSION_REQUIRED","Sign in to continue");
  return session.user;
}
export async function member(tx: Tx,userId: string,workspaceId: string,minimum: "Viewer"|"Developer"|"Admin"="Viewer") {
  const m = requireValue(await tx.workspaceMember.findUnique({where:{workspaceId_userId:{workspaceId,userId}}}),"Workspace");
  const rank = ["Viewer","Developer","Admin"];
  if (rank.indexOf(m.role)<rank.indexOf(minimum)) throw new Fault(403,"FORBIDDEN","Role does not permit this operation");
  return m;
}
export async function environment(tx: Tx,userId: string,id: string,level: "Viewer"|"Developer"|"Admin"="Viewer") {
  const env = requireValue(await tx.environment.findUnique({where:{id},include:{project:true}}),"Environment");
  await member(tx,userId,env.project.workspaceId,level);
  return env;
}
export async function machine(tx: Tx,req: Request) {
  const auth = req.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) throw new Fault(401,"KEY_REQUIRED","Supply an environment API key");
  const key = await tx.apiKey.findUnique({where:{digest:digest(auth.slice(7))},include:{environment:true}});
  if (!key || key.revokedAt) throw new Fault(401,"INVALID_KEY","API key is invalid or revoked");
  return key.environment;
}
