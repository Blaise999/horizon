"use client";
import { useEffect,useState } from 'react';
import Link from 'next/link';
import { AuthFrame } from '@/components/dashboard/AuthFrame';
import { sendResetLink,setNewPassword,signOut } from '@/libs/horizon';
import { supabase } from '@/libs/supabase';
import { passwordError } from '@/libs/registration';
export default function PasswordPage(){
 const [email,setEmail]=useState(''),[pw,setPw]=useState(''),[confirm,setConfirm]=useState(''),[reset,setReset]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{try{const client=supabase();const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'||(event==='SIGNED_IN'&&session))setReset(true);});client.auth.getSession().then(({data})=>{if(data.session)setReset(true);});return()=>subscription.unsubscribe();}catch{}},[]);
 async function run(fn:()=>Promise<unknown>,msg:string){setBusy(true);setError('');setMessage('');try{await fn();setMessage(msg);}catch(e){setError(e instanceof Error?e.message:'Could not complete this operation.');}finally{setBusy(false);}}
 async function update(){const issue=passwordError(pw)|| (pw!==confirm?'The two passwords must match.':'');if(issue){setError(issue);return;}await run(async()=>{await setNewPassword(pw);await signOut();setReset(false);setPw('');setConfirm('');},'Password saved. Sign in with your new password and email verification code.');}
 return <AuthFrame><div className="hd-eyebrow">ACCOUNT SECURITY</div><h2>{reset?'Choose a new password':'Reset your password'}</h2><p>{reset?'Set your password to finish an invitation or password recovery.':'Request a secure password reset link.'}</p>{error&&<div role="alert" className="hd-alert hd-alert-error">{error}</div>}{message&&<div role="status" className="hd-alert hd-alert-success">{message}</div>}<div className="hd-form">{!reset?<><label className="hd-field">Email address<input value={email} type="email" onChange={e=>setEmail(e.target.value)}/></label><button className="hd-btn" disabled={busy||!email} onClick={()=>void run(()=>sendResetLink(email),'If the address is registered, check your email for a reset link.')}>Email me a reset link</button></>:<><label className="hd-field">New password<input type="password" autoComplete="new-password" minLength={15} value={pw} onChange={e=>setPw(e.target.value)}/></label><label className="hd-field">Confirm password<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><button className="hd-btn" disabled={busy||!pw||!confirm} onClick={()=>void update()}>Save password</button></>}</div><div className="hd-auth-footer"><Link href="/login">Back to sign in</Link></div></AuthFrame>;
}
