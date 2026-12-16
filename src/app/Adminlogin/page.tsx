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
  let stage="ADMIN_REQUEST_FAILED", reference="unavailable";
  const started=Date.now();
  const log=(code:string)=>console.info("[horizon.admin.browser]",{code,reference,elapsedMs:Date.now()-started});
  try{
   const response=await fetch("/api/auth/admin-login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
   const data=await response.json();
   reference=typeof data.reference==="string"?data.reference:"unavailable";
   log("ADMIN_RESPONSE_"+response.status);
   if(!response.ok)throw new Error(data.error||"Sign-in failed.");
   stage="ADMIN_RESPONSE_INVALID";
   if(typeof data.access_token!=="string"||typeof data.refresh_token!=="string")throw new Error("Invalid response");
   stage="ADMIN_BROWSER_CONFIG_FAILED";
   const client=supabase();
   log("ADMIN_BROWSER_CONFIG_OK");
   stage="ADMIN_BROWSER_SESSION_FAILED";
   const result=await client.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
   if(result.error||!result.data.session)throw new Error("Session could not be saved.");
   log("ADMIN_BROWSER_SESSION_OK");
   stage="ADMIN_BROWSER_STORAGE_FAILED";
   const saved=await client.auth.getSession();
   if(saved.error||!saved.data.session)throw new Error("Session could not be restored.");
   stage="ADMIN_BROWSER_PERMISSION_FAILED";
   const permission=await client.rpc("horizon_is_admin");
   if(permission.error||permission.data!==true)throw new Error("Admin permission check failed");
   log("ADMIN_BROWSER_REDIRECT");
   window.location.replace("/Admin");
  }catch{console.warn("[horizon.admin.browser]",{code:stage,reference,elapsedMs:Date.now()-started});setError("Admin sign-in could not complete. ("+stage+") Reference: "+reference);}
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
