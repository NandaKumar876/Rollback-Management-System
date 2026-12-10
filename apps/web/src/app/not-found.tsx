import Link from "next/link";
import {Brand} from "../components/brand";
export default function NotFound(){return <main className="auth stack"><Brand/><h1>Page not found</h1><p>This RMS page could not be located.</p><Link className="textlink" href="/console">Return to overview</Link></main>;}
