"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, KeyRound, LogOut, RefreshCw, Mail } from "lucide-react";
import { Shell } from "@/components/dashboard/Shell";
import { useWorkspaceProfile } from "@/components/dashboard/useWorkspaceProfile";
import { supabase } from "@/libs/supabase";
import { sendResetLink } from "@/libs/horizon";

type SecurityInfo = { owner:string; email:string; verified:boolean; lastSignIn:string|null; mfaCount:number|null; assurance:string|null };
export default function SecurityCenter() {
  const router=useRouter();
  const {profile}=useWorkspaceProfile();
  const userId=profile?.id;
  const [rawInfo,setInfo]=useState<SecurityInfo|null>(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(""),[message,setMessage]=useState("");
  const info=rawInfo?.owner===userId?rawInfo:null;
  const [confirm,setConfirm]=useState<"others"|"global"|null>(null);
  const load=useCallback(async()=>{
    if(!userId){setInfo(null);return;}
    setLoading(true);setError("");
    try {
      const auth=supabase().auth;
      const user=await auth.getUser();
      if(user.error||!user.data.user||user.data.user.id!==userId)throw new Error("Unable to verify this session. Please sign in again.");
      const [factors,aal]=await Promise.all([auth.mfa.listFactors(),auth.mfa.getAuthenticatorAssuranceLevel()]);
      setInfo({owner:userId,email:user.data.user.email||"",verified:Boolean(user.data.user.email_confirmed_at),lastSignIn:user.data.user.last_sign_in_at||null,mfaCount:factors.error?null:factors.data.all.filter(f=>f.status==="verified").length,assurance:aal.error?null:aal.data.currentLevel});
    } catch(e){setInfo(null);setError(e instanceof Error?e.message:"Unable to load security information.");}
    finally{setLoading(false);}
  },[userId]);
  useEffect(()=>{setConfirm(null);setMessage("");void load()},[load]);
  const action=async(fn:()=>Promise<void>,success:string)=>{setBusy(true);setError("");setMessage("");try{await fn();setMessage(success)}catch(e){setError(e instanceof Error?e.message:"Security operation failed.")}finally{setBusy(false);}};
  const revoke=async()=>{if(!confirm||!info)return;const scope=confirm;setConfirm(null);await action(async()=>{const {error}=await supabase().auth.signOut({scope});if(error)throw new Error(error.message);if(scope==="global")router.replace("/dashboard/loginpage");},scope==="others"?"Other sessions' refresh tokens were revoked.":"Signed out.");};
  return <Shell title="Security center" subtitle="Review your authentication details and manage access to your account.">
    <div className="hd-section-tools"><div><h2>Account protection</h2><p className="hd-muted">Status is retrieved from the authentication provider, not estimated.</p></div><button className="hd-filter" disabled={busy||loading} onClick={()=>void load()}><RefreshCw size={16}/>Refresh</button></div>
    {error&&<p role="alert" className="hd-alert hd-alert-error">{error}</p>}{message&&<p role="status" className="hd-alert hd-alert-success">{message}</p>}
    <div className="hd-security-grid">
      <section className="hd-panel hd-panel-pad"><Mail size={23}/><h3>Email & recovery</h3><p className="hd-muted">{loading?"Checking…":info?info.email||"No email on file":"Unavailable"}</p><strong>{info?info.verified?"Email verified":"Email not verified":"Verification unavailable"}</strong><p className="hd-muted">Send a password recovery link to the address on your authenticated account.</p><button className="hd-btn hd-btn-light" disabled={busy||loading||!info?.email} onClick={()=>void action(()=>sendResetLink(info!.email),"Recovery request submitted. Check your inbox.")}><KeyRound size={16}/>Send recovery link</button></section>
      <section className="hd-panel hd-panel-pad"><ShieldCheck size={23}/><h3>Authentication factors</h3><p className="hd-muted">{loading?"Checking…":info?.mfaCount==null?"Factor status unavailable":`${info.mfaCount} verified additional factor(s)`}</p><strong>{info?.assurance==="aal2"?"Session used additional verification":info?.assurance==="aal1"?"Single-factor session":"Assurance unavailable"}</strong><p className="hd-muted">Factor enrollment and enforcement require a reviewed authentication policy and sign-in flow. This page reports actual status only.</p></section>
      <section className="hd-panel hd-panel-pad"><LogOut size={23}/><h3>Session management</h3><p className="hd-muted">Last recorded sign-in: {info?.lastSignIn?new Date(info.lastSignIn).toLocaleString():"Unavailable"}</p><div className="hd-section-actions"><button className="hd-btn hd-btn-light" disabled={busy||loading||!info} onClick={()=>setConfirm("others")}>Revoke other sessions</button><button className="hd-btn hd-btn-danger" disabled={busy||loading||!info} onClick={()=>setConfirm("global")}>Sign out everywhere</button></div><p className="hd-muted">Revocation prevents refresh of existing sessions. Issued access tokens may remain valid until expiry.</p>{confirm&&<div className="hd-alert" role="group" aria-label="Confirm session revocation"><p>{confirm==="global"?"Sign out on all devices, including this one?":"Revoke other sessions and keep this one?"}</p><div className="hd-section-actions"><button className="hd-btn hd-btn-danger" disabled={busy} onClick={()=>void revoke()}>Confirm</button><button className="hd-filter" onClick={()=>setConfirm(null)}>Cancel</button></div></div>}</section>
      <section className="hd-panel hd-panel-pad"><h3>Recognize suspicious activity?</h3><p className="hd-muted">Never share a password, recovery link or verification code. Review account notices and contact support if you see unexpected changes.</p><Link className="hd-link" href="/dashboard/support">Contact support →</Link><p className="hd-muted">A device inventory and complete sign-in history are not available in this application.</p></section>
    </div>
  </Shell>;
}
