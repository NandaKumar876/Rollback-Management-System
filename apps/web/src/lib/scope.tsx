"use client";
import {createContext,useContext,type ReactNode,useEffect,useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {useRouter} from "next/navigation";
import {api,type Space,type Profile,type Project} from "./api";
export function useData<T>(path:string,enabled=true,interval?:number){
 return useQuery<T>({queryKey:[path],queryFn:()=>api<T>(path),enabled,refetchInterval:interval});
}
export function useAction(){
 const qc=useQueryClient(),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 return {message,busy,run:async(fn:()=>Promise<void>,success="Saved")=>{setBusy(true);setMessage("");try{await fn();await qc.invalidateQueries();setMessage(success);}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}};
}
function useSelection(){
 const router=useRouter(),qc=useQueryClient();
 const profile=useData<Profile>("auth/me"),spaces=useData<Space[]>("workspaces",!!profile.data);
 const [w,setW]=useState(""),[e,setE]=useState("");
 useEffect(()=>{setW(localStorage.getItem("rms.workspace")??"");setE(localStorage.getItem("rms.environment")??"");},[]);
 useEffect(()=>{if(profile.error?.message==="Sign in to continue")router.replace("/login");},[profile.error,router]);
 const ws=spaces.data?.find(v=>v.id===w)??spaces.data?.[0];
 const projects=useData<Project[]>("projects?workspaceId="+ws?.id,!!ws);
 const envs=projects.data?.flatMap(p=>p.environments.map(v=>({...v,project:p.name})))??[];
 const env=envs.find(v=>v.id===e)??envs[0];
 useEffect(()=>{if(!ws)return;const s=new EventSource("/api/v1/events?workspaceId="+ws.id);s.onmessage=()=>{void qc.invalidateQueries();};return ()=>s.close();},[ws,qc]);
 return {profile:profile.data,spaces:spaces.data??[],projects:projects.data??[],ws,env,envs,
  loading:profile.isLoading||spaces.isLoading||projects.isLoading,error:profile.error??spaces.error??projects.error,
  setWorkspace:(v:string)=>{localStorage.setItem("rms.workspace",v);setW(v);},
  setEnv:(v:string)=>{localStorage.setItem("rms.environment",v);setE(v);}};
}
const Scope=createContext<ReturnType<typeof useSelection>|null>(null);
export function ScopeProvider({children}:{children:ReactNode}){const value=useSelection();return <Scope.Provider value={value}>{children}</Scope.Provider>;}
export function useScope(){const scope=useContext(Scope);if(!scope)throw Error("Missing console scope");return scope;}
