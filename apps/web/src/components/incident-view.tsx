"use client";
import Link from "next/link";
import {api,type Incident} from "../lib/api";
import {useAction,useData,useScope} from "../lib/scope";
import {Panel,Empty,Button,Notice,Badge} from "./ui";
export function IncidentView({id}:{id?:string}){
 const {env}=useScope(),a=useAction();
 const list=useData<Incident[]>("incidents?environmentId="+env?.id,!!env&&!id,5000),detail=useData<Incident>("incidents/"+id,!!id,5000);
 if(!id)return <Panel title="Environment incidents">{list.data?.length?<table><thead><tr><th>Affected feature</th><th>Severity</th><th>Status</th><th>Recovery</th></tr></thead><tbody>{list.data.map(i=><tr key={i.id}><td><Link href={"/console/incidents/"+i.id}>{i.rollout.flag.name}</Link></td><td><Badge>{i.severity}</Badge></td><td>{i.status}</td><td>{i.recovery}</td></tr>)}</tbody></table>:<Empty>{list.error?.message??"No incidents recorded."}</Empty>}</Panel>;
 const i=detail.data;if(!i)return <Empty>{detail.error?.message??"Loading incident…"}</Empty>;
 return <div className="stack"><Panel title={i.rollout.flag.name} action={<Badge>{i.severity}</Badge>}><div className="pad stack"><code>{i.id}</code><p>{i.trigger}</p><p>Configuration v{i.previousVersion} restored as v{i.restoredVersion}. Recovery {i.recovery.toLowerCase()}.</p><div className="actions"><Badge>{i.status}</Badge>{(i.status==="OPEN"?["acknowledge","resolve"]:i.status==="ACKNOWLEDGED"?["resolve"]:[]).map(op=><Button key={op} onClick={()=>{if(confirm(op+" this incident?"))void a.run(async()=>{await api("incidents/"+id+"/"+op,{});});}}>{op}</Button>)}<a className="textlink" href={"/api/v1/incidents/"+id} download={"incident-"+id+".json"}>Export JSON</a><a className="textlink" href={"/api/v1/incidents/"+id+"?format=markdown"}>Export Markdown</a></div><Notice message={a.message}/></div></Panel><Panel title="Incident timeline"><ol className="timeline">{i.events.map(e=><li key={e.id}>{e.message}<time>{new Date(e.createdAt).toLocaleString()}</time></li>)}</ol></Panel></div>;
}
