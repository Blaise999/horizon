"use client";
import { useState, type FormEvent } from "react";
import { supabase } from "@/libs/supabase";

export default function AdminLoginPage(){
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault(); if(busy)return; setBusy(true);setError("");
  try{
   const response=await fetch("/api/auth/admin-login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Sign-in failed.");
   const result=await supabase().auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
   if(result.error)throw result.error;
   window.location.assign("/Admin");
  }catch{setError("Admin sign-in failed. Check your credentials or try again later.");}
  finally{setBusy(false);}
 }
 return <main style={{maxWidth:420,margin:"80px auto",padding:24}}>
  <h1>Horizon admin sign-in</h1>
  <form onSubmit={submit} style={{display:"grid",gap:16,marginTop:24}}>
   <label>Username<input style={{display:"block",width:"100%",padding:12,border:"1px solid #888"}} autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)}/></label>
   <label>Password<input style={{display:"block",width:"100%",padding:12,border:"1px solid #888"}} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
   {error&&<p role="alert">{error}</p>}
   <button disabled={busy} style={{padding:12,background:"#164e63",color:"white"}}>{busy?"Signing in…":"Sign in"}</button>
  </form>
 </main>;
}
