import { Router, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { atomic, type Tx, db } from "../../../packages/database/src/client";
import { audit } from "../../../packages/database/src/events";
import { Fault } from "../../../packages/shared/src/errors";
import { COOKIE, sessionToken, user } from "./access";
import { digest, hashPassword, token, verifyPassword } from "./crypto";
export const auth = Router();
const credentials = z.object({email:z.email().max(254).transform(s=>s.toLowerCase()),password:z.string().min(1).max(256)});
const registration = credentials.extend({name:z.string().trim().min(1).max(80),password:z.string().min(12).max(256)});
const limited = rateLimit({windowMs:15*60000,limit:40,standardHeaders:"draft-7",legacyHeaders:false,message:{error:{code:"RATE_LIMIT",message:"Try again later"}}});
const cookie = {httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/"};
async function createSession(tx: Tx,id: string) {
  const raw = token(), expires = new Date(Date.now()+7*86400000);
  await tx.session.create({data:{id:digest(raw),userId:id,expiresAt:expires}});
  return {raw,expires};
}
function setCookie(res: Response,s: {raw:string;expires:Date}) { res.cookie(COOKIE,s.raw,{...cookie,expires:s.expires}); }

auth.post("/register",limited,async(req,res)=>{
  const input=registration.parse(req.body), hash=await hashPassword(input.password);
  const result=await atomic(async tx=>{
    const profile=await tx.user.create({data:{name:input.name,email:input.email,passwordHash:hash},select:{id:true,name:true,email:true}});
    await audit(tx,null,profile.id,"auth.register",profile.id);
    return {profile,session:await createSession(tx,profile.id)};
  });
  setCookie(res,result.session);res.status(201).json(result.profile);
});
auth.post("/login",limited,async(req,res)=>{
  const input=credentials.parse(req.body);
  const profile=await db.user.findUnique({where:{email:input.email}});
  if (!await verifyPassword(input.password,profile?.passwordHash) || !profile) throw new Fault(401,"INVALID_LOGIN","Invalid email or password");
  const session=await atomic(async tx=>{await audit(tx,null,profile.id,"auth.login",profile.id);return createSession(tx,profile.id);});
  setCookie(res,session);res.json({id:profile.id,email:profile.email,name:profile.name});
});
auth.post("/logout",async(req,res)=>{
  const actor=await user(req);
  await atomic(async tx=>{await tx.session.deleteMany({where:{id:digest(sessionToken(req))}});await audit(tx,null,actor.id,"auth.logout",actor.id);});
  res.clearCookie(COOKIE,cookie).sendStatus(204);
});
auth.get("/me",async(req,res)=>{res.json(await user(req));});
auth.patch("/me",async(req,res)=>{
  const u=await user(req), name=z.string().trim().min(1).max(80).parse(req.body.name);
  res.json(await db.user.update({where:{id:u.id},data:{name},select:{id:true,name:true,email:true}}));
});
