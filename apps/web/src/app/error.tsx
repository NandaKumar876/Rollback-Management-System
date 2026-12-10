"use client";
import {Button} from "../components/ui";
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){return <main className="auth stack"><h1>Unable to load this view</h1><p>The request could not be completed. Retry to reload the console.</p><Button onClick={reset}>Try again</Button></main>;}
