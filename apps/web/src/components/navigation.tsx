"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {LayoutDashboard,Flag,GitBranch,Activity,ShieldAlert,TriangleAlert,ScrollText,KeyRound,Users,Box,Layers,BookOpen,Bell,Settings,User,FlaskConical,Building2} from "lucide-react";
import type {ReactNode} from "react";
import {Brand} from "./brand";
import {useScope} from "../lib/scope";
const groups=[
 {label:"Release operations",items:[["Overview","",LayoutDashboard],["Feature flags","flags",Flag],["Rollouts","rollouts",GitBranch],["Live metrics","metrics",Activity],["Release risk","risk",ShieldAlert],["Incidents","incidents",TriangleAlert]]},
 {label:"Workspace",items:[["Workspaces","workspaces",Building2],["Projects","projects",Box],["Environments","environments",Layers],["Policies","policies",ShieldAlert],["API keys","keys",KeyRound],["Team","team",Users],["Audit log","audit",ScrollText],["Notifications","notifications",Bell],["Settings","settings",Settings]]},
 {label:"Developer",items:[["Demo playground","playground",FlaskConical],["SDK guide","sdk",BookOpen],["Profile","profile",User]]}
] as const;
export function Navigation({children}:{children:ReactNode}){
 const scope=useScope(),pathname=usePathname();
 return <div className="frame"><aside className="sidebar"><Brand/><nav aria-label="Console">{groups.map(g=><div key={g.label} className="contents"><p className="navgroup">{g.label}</p>{g.items.map(([label,path,Icon])=>{
 const url="/console"+(path?"/"+path:"");return <Link key={label} href={url} className="navlink" aria-current={(path?pathname.startsWith(url):pathname===url)?"page":undefined}><Icon size={15}/>{label}</Link>;
 })}</div>)}</nav></aside><div><header className="topnav"><div className="actions"><select className="control" aria-label="Active workspace" value={scope.ws?.id??""} onChange={e=>scope.setWorkspace(e.target.value)}>{!scope.ws&&<option>No workspace</option>}{scope.spaces.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select><span>/</span><select className="control" aria-label="Active environment" value={scope.env?.id??""} onChange={e=>scope.setEnv(e.target.value)}>{!scope.env&&<option>No environment</option>}{scope.envs.map(v=><option key={v.id} value={v.id}>{v.project} · {v.name}</option>)}</select></div><Link href="/console/profile">{scope.profile?.name}</Link></header><main className="content">{scope.loading?<p role="status">Loading workspace…</p>:scope.error?<p role="alert">{scope.error.message}</p>:children}</main></div></div>;
}
