"use client";
import Link from "next/link";
import {Chart} from "./charts";
import {Panel,Empty,Badge} from "./ui";
import {useData,useScope} from "../lib/scope";
import type {Metrics,Rollout,Flag,Incident,Activity} from "../lib/api";
export function Overview({mode="overview"}:{mode?:string}){
 const {env,ws}=useScope(),q="?environmentId="+env?.id;
 const metrics=useData<Metrics>("metrics"+q,!!env,5000),flags=useData<Flag[]>("flags"+q+"&take=200",!!env),
  releases=useData<Rollout[]>("rollouts"+q+"&take=200",!!env,5000),incidents=useData<Incident[]>("incidents"+q,!!env,5000),
  audit=useData<Activity[]>("audit?workspaceId="+ws?.id+"&take=6",!!ws);
 const latest=releases.data?.[0], detail=useData<Rollout>("rollouts/"+latest?.id,!!latest,5000);
 if(!env)return <Empty><Link className="textlink" href="/console/onboarding">Create a workspace, project and environment to begin.</Link></Empty>;
 const error=[metrics,flags,releases,incidents,audit,detail].find(x=>x.error)?.error;
 if(error)return <Empty>{error.message}</Empty>;
 const data=metrics.data;if(!data)return <Empty>Loading release telemetry…</Empty>;
 const rows=data.series.map(p=>({time:new Date(p.at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"}),"Error %":p.all.errorRate===null?null:p.all.errorRate*100,"P95 ms":p.all.p95,Successful:p.all.success,Failed:p.all.failed,"Control P95":p.control.p95,"Treatment P95":p.treatment.p95}));
 const rs=releases.data??[],windows=detail.data?.windows??[],risk=windows[0]?.snapshot.risk;
 const stats:Record<string,string|number>={"Feature flags":flags.data?.length??0,"Active rollouts":rs.filter(r=>["RUNNING","PAUSED","HEALTHY"].includes(r.state)).length,"Healthy releases":rs.filter(r=>["HEALTHY","COMPLETED"].includes(r.state)).length,"Failed releases":rs.filter(r=>["FAILED","ROLLED_BACK"].includes(r.state)).length,"Automatic rollbacks":incidents.data?.filter(i=>!["Manual rollback","Emergency kill switch"].includes(i.trigger)).length??0,"Error rate":data.all.errorRate===null?"—":(100*data.all.errorRate).toFixed(1)+"%","P95 latency":data.all.p95===null?"—":data.all.p95+" ms",Requests:data.all.total,"Release risk":risk?windows[0].risk+"/100":"—"};
 return <div className="stack">{mode==="overview"&&<div className="stats">{Object.entries(stats).map(([k,v])=><div key={k} className="stat"><span>{k}</span><strong>{v}</strong></div>)}</div>}{mode!=="risk"&&<><div className="row"><small>Last 5 minutes · {data.synthetic} synthetic requests</small><small>Refreshes every 5s</small></div><div className="grid2">{[["Error rate",["Error %"]],["Response latency",["P95 ms"]],["Request outcomes",["Successful","Failed"]],["Cohort comparison",["Control P95","Treatment P95"]]].map(([label,keys])=><Panel key={String(label)} title={String(label)}>{data.all.total?<Chart data={rows} keys={keys as string[]}/>:<Empty>Awaiting telemetry for this environment.</Empty>}</Panel>)}</div></>}
 {mode!=="metrics"&&<Panel title="Release risk">{risk?<div className="pad stack"><div className="row"><strong>{windows[0].risk} / 100</strong><Badge>{risk.classification}</Badge></div>{Object.entries(risk.factors).map(([key,value])=><div className="row" key={key}><span>{key.replace(/([A-Z])/g," $1")}</span><span>{value.toFixed(1)} points</span></div>)}<Chart data={[...windows].reverse().map(w=>({time:new Date(w.endedAt).toLocaleTimeString(),Risk:w.risk}))} keys={["Risk"]}/></div>:<Empty>Risk factors appear after the first monitored rollout window.</Empty>}</Panel>}
 {mode==="overview"&&<div className="grid2"><Panel title="Recent incidents">{incidents.data?.length?<ul className="timeline">{incidents.data.slice(0,5).map(i=><li key={i.id}><Link className="textlink" href={"/console/incidents/"+i.id}>{i.rollout.flag.name} · {i.trigger}</Link><time>{new Date(i.detectedAt).toLocaleString()}</time></li>)}</ul>:<Empty>No incidents recorded.</Empty>}</Panel><Panel title="Recent audit activity"><ul className="timeline">{audit.data?.map(a=><li key={a.id}>{a.operation}<time>{new Date(a.createdAt).toLocaleString()}</time></li>)}</ul></Panel></div>}</div>;
}
