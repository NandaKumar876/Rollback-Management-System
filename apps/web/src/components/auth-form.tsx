"use client";
import Link from "next/link";
import {useState} from "react";
import {useForm} from "react-hook-form";
import {useRouter} from "next/navigation";
import {z} from "zod";
import {Brand} from "./brand";
import {Button,Field,Notice} from "./ui";
import {api} from "../lib/api";
export function AuthForm({register=false}:{register?:boolean}){
 const form=useForm<{name:string;email:string;password:string}>(),router=useRouter(),[error,setError]=useState("");
 return <main className="auth"><Brand/><h1>{register?"Create your account":"Sign in to RMS"}</h1><form className="panel form" onSubmit={form.handleSubmit(async data=>{
  try{z.email().parse(data.email);await api("auth/"+(register?"register":"login"),data);router.replace(register?"/console/onboarding":"/console");}
  catch(e){setError((e as Error).message);}
 })}>{register&&<Field label="Full name"><input autoComplete="name" required {...form.register("name")}/></Field>}<Field label="Email"><input type="email" autoComplete="email" required {...form.register("email")}/></Field><Field label={register?"Password (12 or more characters)":"Password"}><input type="password" autoComplete={register?"new-password":"current-password"} minLength={register?12:1} required {...form.register("password")}/></Field><Notice message={error}/><Button variant="primary" disabled={form.formState.isSubmitting}>{register?"Create account":"Sign in"}</Button></form><small><Link className="textlink" href={register?"/login":"/register"}>{register?"Already registered? Sign in":"Create an RMS account"}</Link></small></main>;
}
