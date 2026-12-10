import {notFound} from "next/navigation";
import {Console} from "../../../components/console";
const sections=new Set("overview flags rollouts metrics risk incidents workspaces projects environments policies keys team audit notifications settings profile onboarding sdk playground".split(" "));
export default async function Page({params}:{params:Promise<{parts?:string[]}>}){
 const {parts=[]}=await params;if(parts.length&&!sections.has(parts[0]))notFound();
 if(parts.length>1&&!["flags","incidents","rollouts"].includes(parts[0]))notFound();
 if(parts.length>2&&(parts[0]!=="flags"||!["history","targeting"].includes(parts[2])||parts.length>3))notFound();
 return <Console parts={parts}/>;
}
