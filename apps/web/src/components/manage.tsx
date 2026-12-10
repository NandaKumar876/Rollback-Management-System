"use client";
import {useState,type ReactNode,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {api,type Item,type Activity} from "../lib/api";
import {useAction,useData,useScope} from "../lib/scope";
import {Button,Panel,Field,Notice,Empty} from "./ui";
function Form({title,label,children,submit}:{title:string;label:string;children:ReactNode;submit:(f:FormData)=>Promise<void>}){
 const a=useAction();return <Panel title={title}><form className="form" onSubmit={(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);void a.run(()=>submit(f));}}>{children}<Button variant="primary" disabled={a.busy}>{label}</Button><Notice message={a.message}/></form></Panel>;
}
export function Manage({view}:{view:string}){
 const s=useScope(),router=useRouter(),action=useAction(),[secret,setSecret]=useState("");
 const [project,setProject]=useState(""),pid=s.projects.find(p=>p.id===project)?.id??s.projects[0]?.id;
 const eid=s.env?.id,ws=s.ws?.id;
 const members=useData<{userId:string;role:string;user:{name:string;email:string}}[]>("workspaces/"+ws+"/members",!!ws&&view==="team");
 const keys=useData<(Item&{revokedAt:string|null})[]>("api-keys?environmentId="+eid,!!eid&&view==="keys");
 const stream=useData<Activity[]>(view+"?workspaceId="+ws,!!ws&&["audit","notifications"].includes(view),5000);
 const input=(label:string,key="name",initial="")=><Field label={label}><input key={initial} name={key} defaultValue={initial} required/></Field>;
 if(view==="onboarding"||view==="workspaces"||view==="projects"||view==="environments")return <div className="stack">
 {(view==="workspaces"||view==="onboarding")&&<Form title="Create workspace" label="Create workspace" submit={async f=>{const w=await api<Item>("workspaces",{name:f.get("name")});s.setWorkspace(w.id);}}>{input("Workspace name")}</Form>}
 {(view==="projects"||view==="onboarding")&&ws&&<Form title="Create project" label="Create project" submit={async f=>{const p=await api<Item>("projects",{workspaceId:ws,name:f.get("name")});setProject(p.id);}}>{input("Project name")}</Form>}
 {(view==="environments"||view==="onboarding")&&pid&&<Form title="Create environment" label="Create environment" submit={async f=>{const env=await api<Item>("environments",{projectId:pid,name:f.get("name")});s.setEnv(env.id);if(view==="onboarding")router.push("/console");}}><Field label="Project"><select value={pid} onChange={e=>setProject(e.target.value)}>{s.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>{input("Environment name")}</Form>}
 {view!=="onboarding"&&<Panel title={view==="workspaces"?"Available workspaces":view==="projects"?"Workspace projects":"Project environments"}><ul className="timeline">{(view==="workspaces"?s.spaces:view==="projects"?s.projects:s.envs).map(x=><li key={x.id}>{x.name}</li>)}</ul></Panel>}</div>;
 if(view==="profile")return <div className="stack"><Form title={s.profile?.email??"Profile"} label="Update profile" submit={async f=>{await api("auth/me",{name:f.get("name")},"PATCH");}}>{input("Display name","name",s.profile?.name)}</Form><Button onClick={()=>action.run(async()=>{await api("auth/logout",{});location.assign("/login");})}>Sign out</Button><Notice message={action.message}/></div>;
 if(!ws)return <Empty>Create a workspace to continue.</Empty>;
 if(view==="settings")return <Form title="Workspace settings" label="Save name" submit={async f=>{await api("workspaces/"+ws,{name:f.get("name")},"PATCH");}}>{input("Workspace name","name",s.ws?.name)}</Form>;
 if(view==="team")return <div className="stack"><Form title="Add or update a registered member" label="Save membership" submit={async f=>{await api("workspaces/"+ws+"/members",{email:f.get("email"),role:f.get("role")});}}>{input("Registered email","email")}<Field label="Role"><select name="role"><option>Viewer</option><option>Developer</option><option>Admin</option></select></Field></Form><Panel title="Members"><ul className="timeline">{members.data?.map(m=><li key={m.userId}>{m.user.name} · {m.role}<small> {m.user.email}</small></li>)}</ul><Notice message={members.error?.message??""}/></Panel></div>;
 if(view==="keys")return !eid?<Empty>Select an environment.</Empty>:<div className="stack"><Form title="Issue environment key" label="Generate key" submit={async f=>setSecret((await api<{secret:string}>("api-keys",{name:f.get("name"),environmentId:eid})).secret)}>{input("Key name")}</Form>{secret&&<Panel title="Copy this key now"><div className="pad stack"><code>{secret}</code><Button onClick={()=>setSecret("")}>Dismiss key</Button></div></Panel>}<Panel title="Environment keys"><div className="pad stack">{keys.data?.map(k=><div className="row" key={k.id}>{k.name}{k.revokedAt?<small>Revoked</small>:<div className="actions">{["rotate","revoke"].map(op=><Button key={op} onClick={()=>{if(confirm(op+" "+k.name+"? The current credential will stop working."))void action.run(async()=>{const r=await api<{secret?:string}>("api-keys/"+k.id+"/"+op,{});setSecret(r.secret??"");});}}>{op}</Button>)}</div>}</div>)}</div><Notice message={keys.error?.message??action.message}/></Panel></div>;
 if(view==="audit"||view==="notifications")return <Panel title={view==="audit"?"Workspace audit trail":"Recent notifications"}>{stream.data?.length?<ul className="timeline">{stream.data.map(a=><li key={a.id}>{a.operation??a.message}<time>{new Date(a.createdAt).toLocaleString()} · {a.actor??a.kind}</time><small>{a.resource}</small></li>)}</ul>:<Empty>{stream.error?.message??"No events yet."}</Empty>}</Panel>;
 return null;
}
