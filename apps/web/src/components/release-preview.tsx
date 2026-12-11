"use client";

import { useState } from "react";
import { Activity, GitBranch, RotateCcw } from "lucide-react";

const phases = [
  { label: "Rollout", title: "Initial exposure", exposure: "10%", state: "Healthy", version: "v2", color: "#a6ef8d" },
  { label: "Regression", title: "Threshold breached", exposure: "25%", state: "Unhealthy", version: "v3", color: "#ffad84" },
  { label: "Recovery", title: "Baseline restored", exposure: "10%", state: "Verified", version: "v4", color: "#9cead0" },
];

export function ReleasePreview() {
  const [index, setIndex] = useState(0);
  const phase = phases[index];
  return <section className="signal" aria-label="Interactive release example">
    <header><span><Activity size={16}/> Release monitor</span><small>Simulation</small></header>
    <div className="signal-field" style={{color:phase.color}}>
      <div className="signal-label"><GitBranch size={14}/> new-checkout <b>{phase.version}</b></div>
      <svg viewBox="0 0 520 216" role="img" aria-label={phase.title+" signal illustration"} preserveAspectRatio="none">
        {Array.from({length:42},(_,row)=>{
          const points=Array.from({length:101},(_,i)=>{
            const x=i*5.2;
            const center=260+row*1.05;
            const wave=Math.exp(-(((x-center)/115)**2))*Math.sin(x/66+row*.046+index*.85);
            const y = 89 + row * 2.6 - wave * (index === 1 ? 108 : 77) - Math.cos(x / 95 + row * .06) * 12;
            return x.toFixed(2) + "," + y.toFixed(2);
          }).join(" ");
          return <polyline key={row} points={points} fill="none" stroke="currentColor" strokeWidth=".85" opacity={.34+row*.014}/>;
        })}
      </svg>
      <div className="signal-status"><i/>{phase.state}</div>
    </div>
    <div className="signal-readout" aria-live="polite"><div><small>Exposure</small><strong>{phase.exposure}</strong></div><div><small>Release event</small><b>{phase.title}</b></div></div>
    <div className="signal-controls" aria-label="Preview release stage">{phases.map((s,i)=><button key={s.label} aria-pressed={i===index} onClick={()=>setIndex(i)}>{i===2?<RotateCcw size={13}/>:<i/>}{s.label}</button>)}</div>
  </section>;
}
