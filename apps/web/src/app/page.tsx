import Link from "next/link";
import { Activity, GitBranch, History, BookOpen, Play } from "lucide-react";
import { Brand } from "../components/brand";
import { Button } from "../components/ui";
import { ReleasePreview } from "../components/release-preview";

const features = [
  { icon: GitBranch, title: "Progressive exposure", copy: "Start small. Expand a stable cohort as each release stage earns its promotion." },
  { icon: Activity, title: "Release telemetry", copy: "Compare treatment and control using real request outcomes and latency." },
  { icon: History, title: "Automatic recovery", copy: "Restore a healthy configuration and trace the decision through its incident timeline." },
];

export default function Landing() {
  return <main className="launch">
    <nav className="launch-nav"><Brand/><div className="actions"><a className="guide-link" href="/docs/"><BookOpen size={15}/> API docs</a><Link href="/login">Sign in</Link><Button asChild><Link href="/register">Create account</Link></Button></div></nav>
    <section className="launch-hero"><div className="launch-copy"><h1>Release smarter.<br/><em>Recover faster.</em></h1><p>Control feature exposure, watch release health, and bring your application back to a known healthy configuration.</p><div className="actions"><Button asChild variant="primary"><Link href="/console">Open console</Link></Button><Button asChild><Link href="/console/playground"><Play size={14}/> Guided demo</Link></Button></div></div><ReleasePreview/></section>
    <section className="launch-capabilities" aria-label="Platform capabilities">{features.map(({icon:Icon,title,copy})=><article key={title}><Icon size={24}/><h2>{title}</h2><p>{copy}</p></article>)}</section>
    <footer className="launch-footer"><span>Rollback Management System</span><a href="https://github.com/NandaKumar876/Rollback-Management-System">GitHub repository ↗</a></footer>
  </main>;
}
