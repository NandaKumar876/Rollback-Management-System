import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";
import "./interface.css";
export const metadata:Metadata={title:"RMS · Rollback Management System",description:"Release Smarter. Recover Faster. Feature configuration monitoring and automatic rollback."};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body><Providers>{children}</Providers></body></html>;}
