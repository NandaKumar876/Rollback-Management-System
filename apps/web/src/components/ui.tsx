"use client";
import {Slot} from "@radix-ui/react-slot";
import {cva} from "class-variance-authority";
import {twMerge} from "tailwind-merge";
import type {ButtonHTMLAttributes,ReactNode} from "react";
const variants=cva("button",{variants:{variant:{primary:"primary",secondary:"secondary",danger:"danger"}},defaultVariants:{variant:"secondary"}});
export function Button({asChild,variant,className,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{asChild?:boolean;variant?:"primary"|"secondary"|"danger"}){
 const Comp=asChild?Slot:"button";return <Comp className={twMerge(variants({variant}),className)} {...props}/>;
}
export function Badge({children}:{children:string}){return <span className={"badge b-"+children.toLowerCase()}>{children.replaceAll("_"," ")}</span>;}
export function Empty({children}:{children:ReactNode}){return <div className="empty">{children}</div>;}
export function Panel({title,action,children}:{title:string;action?:ReactNode;children:ReactNode}){return <section className="panel"><header><h2>{title}</h2>{action}</header>{children}</section>;}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>;}
export function Notice({message}:{message:string}){return message?<div role="status" className="notice">{message}</div>:null;}
