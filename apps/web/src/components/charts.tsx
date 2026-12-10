"use client";
import {ResponsiveContainer,AreaChart,Area,CartesianGrid,XAxis,YAxis,Tooltip,Legend} from "recharts";
const colors=["#85e6ac","#efb76e","#8aa9ea"];
export function Chart({data,keys}:{data:Record<string,string|number|null>[];keys:string[]}){
 return <div className="chart" role="img" aria-label={keys.join(" and ")+" over time"}><ResponsiveContainer width="100%" height="100%" minWidth={0}><AreaChart data={data}><CartesianGrid stroke="#303831" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="time" minTickGap={32} tick={{fontSize:11}}/><YAxis width={40} tick={{fontSize:11}}/><Tooltip contentStyle={{background:"#18201b",border:"1px solid #455448"}}/><Legend/>{keys.map((k,i)=><Area key={k} name={k} dataKey={k} type="linear" isAnimationActive={false} stroke={colors[i%3]} fill={colors[i%3]} fillOpacity={0.1}/>)}</AreaChart></ResponsiveContainer></div>;
}
