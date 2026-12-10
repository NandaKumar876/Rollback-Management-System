import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../../apps/api/src/app";
export async function fixture(){
 const a=request.agent(app),email=randomUUID()+"@example.test";
 const login={email,password:randomUUID(),name:"Test operator"};
 await a.post("/api/v1/auth/register").send(login).expect(201);
 const ws=(await a.post("/api/v1/workspaces").send({name:"Release engineering"}).expect(201)).body;
 const project=(await a.post("/api/v1/projects").send({workspaceId:ws.id,name:"Checkout"}).expect(201)).body;
 const env=(await a.post("/api/v1/environments").send({projectId:project.id,name:"sandbox"}).expect(201)).body;
 const key=(await a.post("/api/v1/api-keys").send({environmentId:env.id,name:"Server"}).expect(201)).body;
 const flag=(await a.post("/api/v1/flags").send({environmentId:env.id,key:"new-checkout",name:"New checkout"}).expect(201)).body;
 const rules={windowSeconds:2,freshnessSeconds:4,consecutive:2};
 const policy=(await a.post("/api/v1/policies").send({environmentId:env.id,name:"Checkout policy",rules}).expect(201)).body;
 const rollout=(await a.post("/api/v1/rollouts").send({flagId:flag.id,policyId:policy.id,stages:[
   {exposure:10,observeSeconds:2,minSamples:2,autoPromote:false},{exposure:25,observeSeconds:2,minSamples:2,autoPromote:false}]}).expect(201)).body;
 return {a,login,ws,project,env,key,flag,policy,rollout};
}
