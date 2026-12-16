"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/libs/supabase";

export default function AdminLoginPage(){
 const router=useRouter();
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault(); if(busy)return; setBusy(true);setError("");
  let stage="ADMIN_REQUEST_FAILED";
  try{
   const response=await fetch("/api/auth/admin-login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Sign-in failed.");
   stage="ADMIN_BROWSER_CONFIG_FAILED";
   const client=supabase();
   stage="ADMIN_BROWSER_SESSION_FAILED";
   const result=await client.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
   if(result.error||!result.data.session)throw new Error("Session could not be saved.");
   stage="ADMIN_BROWSER_STORAGE_FAILED";
   const saved=await client.auth.getSession();
   if(saved.error||!saved.data.session)throw new Error("Session could not be restored.");
   router.replace("/Admin");
  }catch{setError(stage==="ADMIN_BROWSER_CONFIG_FAILED"?"Browser configuration missing. Contact the site administrator. ("+stage+")":"Admin sign-in could not complete. ("+stage+")");}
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
