"use client";
import { useEffect,useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save,ShieldCheck,UserRound,LogOut } from "lucide-react";
import Link from "next/link";
import { refreshWorkspaceProfile } from "@/components/dashboard/useWorkspaceProfile";
import { Shell } from "@/components/dashboard/Shell";
import { useWorkspaceProfile } from "@/components/dashboard/useWorkspaceProfile"; import { supabase } from "@/libs/supabase";
import { profileError } from "@/libs/preview-profile";
import { signOut,updateProfile } from "@/libs/horizon";
export default function SettingsPage(){const router=useRouter();const {profile,error:loadError}=useWorkspaceProfile();
 const [first,setFirst]=useState(""),[last,setLast]=useState(""),[phone,setPhone]=useState("");
 const [email,setEmail]=useState(""),[birth,setBirth]=useState("");
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 const [editing,setEditing]=useState(false);
 useEffect(()=>{
   if(!profile || editing) return;
   setFirst(profile.first_name || "");
   setLast(profile.last_name || "");
   setPhone(profile.phone || "");
   setBirth(profile.date_of_birth || "");
   setEmail(profile.email || "");
 },[profile,editing]);
 const save=async(e:FormEvent)=>{
   e.preventDefault();
   if(busy || !profile || profile.view_only)return;
   const problem=profileError({first,last,email,phone,birth});
   if(problem){setError(problem);return;}
   setBusy(true);setError("");setMessage("");
   const address=email.trim().toLowerCase();
   const emailChanged=address!==profile.email.toLowerCase();
   let saved=false;
   try {
     if(first.trim()!==profile.first_name || last.trim()!==profile.last_name || phone.trim()!==profile.phone){
       await updateProfile({first_name:first.trim(),last_name:last.trim(),phone:phone.trim()});
       saved=true;
     }
     if(birth!==profile.date_of_birth || emailChanged){
       const result=await supabase().auth.updateUser({
         ...(birth!==profile.date_of_birth ? {data:{date_of_birth:birth}} : {}),
         ...(emailChanged ? {email:address} : {}),
       });
       if(result.error)throw result.error;
     }
     await refreshWorkspaceProfile(true);
     setEditing(false);
     setMessage(emailChanged?"Email change requested. Check your inboxes for confirmation instructions. Your current address stays visible until verified.":"Your profile was updated.");
   }catch(e){
     if(saved)await refreshWorkspaceProfile(true);
     setError((saved?"Name and phone saved. ":"")+(e instanceof Error?e.message:"Could not update the profile."));
   }finally{setBusy(false);}
 };
 return <Shell title="Account settings" subtitle="Update your details and manage your secure session."><div className="hd-grid2" style={{marginTop:0}}><div className="hd-panel hd-panel-pad"><div className="hd-panel-head"><div><div className="hd-panel-title">Personal information</div><div className="hd-panel-subtitle">Use sample profile details and an email you control.</div></div><span className="hd-metric-icon"><UserRound size={20}/></span></div>{(error||loadError)&&<div className="hd-alert hd-alert-error" style={{marginBottom:15}}>{error||loadError}</div>}{message&&<div className="hd-alert hd-alert-success" style={{marginBottom:15}}>{message}</div>}<form className="hd-form" onSubmit={save} onChange={()=>{setEditing(true);setMessage("");setError("");}}><fieldset disabled={busy||!profile||profile.view_only} style={{display:"grid",gap:15,border:0,minWidth:0,padding:0}}><div className="hd-two"><label className="hd-field">First name<input value={first} required maxLength={100} onChange={e=>setFirst(e.target.value)}/></label><label className="hd-field">Last name<input value={last} required maxLength={100} onChange={e=>setLast(e.target.value)}/></label></div><label className="hd-field">Email address<input required type="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="hd-field">Date of birth<input required type="date" min="1900-01-01" value={birth} onChange={e=>setBirth(e.target.value)}/></label><label className="hd-field">Phone number<input type="tel" required value={phone} maxLength={40} onChange={e=>setPhone(e.target.value)}/></label><button disabled={busy} className="hd-btn" type="submit"><Save size={16}/>{busy?"Saving…":"Save changes"}</button></fieldset></form></div><div className="hd-panel hd-panel-pad"><div className="hd-panel-head"><div><div className="hd-panel-title">Security & access</div><div className="hd-panel-subtitle">Your credentials are managed by Supabase Auth</div></div><span className="hd-metric-icon"><ShieldCheck size={20}/></span></div><div className="hd-alert">Passwords and sessions are handled by Supabase authentication. Financial ledger updates are restricted by database row-level security and admin-checked functions.</div><div style={{display:"grid",gap:12,marginTop:24}}><Link href="/dashboard/security-center" className="hd-btn hd-btn-light">Open security center</Link><button className="hd-btn hd-btn-danger" onClick={async()=>{await signOut();router.replace("/dashboard/loginpage");}}><LogOut size={16}/>Sign out</button></div></div></div></Shell>}
