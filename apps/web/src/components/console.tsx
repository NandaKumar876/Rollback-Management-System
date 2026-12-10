"use client";
import { motion } from "framer-motion";
import { Navigation } from "./navigation";
import { ScopeProvider } from "../lib/scope";
import { Overview } from "./overview";
import { Manage } from "./manage";
import { FlagView } from "./flag-view";
import { RolloutView } from "./rollout-view";
import { IncidentView } from "./incident-view";
import { Playground } from "./playground";
import { SdkGuide } from "./sdk-guide";
export const titles:Record<string,string>={overview:"Release overview",flags:"Feature flags",rollouts:"Rollouts",metrics:"Live metrics",risk:"Release risk",incidents:"Incidents",workspaces:"Workspaces",projects:"Projects",environments:"Environments",policies:"Rollback policies",keys:"API keys",team:"Team management",audit:"Audit log",notifications:"Notifications",settings:"Workspace settings",profile:"User profile",onboarding:"Set up your workspace",sdk:"SDK integration",playground:"Demo playground"};
export function Console({parts}:{parts:string[]}){
 const [section="overview",...rest]=parts;
 return <ScopeProvider><Navigation><div className="page-head"><h1>{titles[section]}</h1></div><motion.div key={parts.join("/")} initial={{opacity:0.8}} animate={{opacity:1}} transition={{duration:.15}}>
 {["overview","metrics","risk"].includes(section)?<Overview mode={section}/>:section==="flags"?<FlagView parts={rest}/>:section==="rollouts"||section==="policies"?<RolloutView rid={rest[0]} policy={section==="policies"}/>:section==="incidents"?<IncidentView id={rest[0]}/>:section==="playground"?<Playground/>:section==="sdk"?<SdkGuide/>:<Manage view={section}/>}
 </motion.div></Navigation></ScopeProvider>;
}
