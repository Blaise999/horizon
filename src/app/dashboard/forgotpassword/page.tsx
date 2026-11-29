"use client";
import { useEffect,useState,type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2, MailCheck } from 'lucide-react';
import { AuthFrame } from '@/components/dashboard/AuthFrame';
import styles from '@/components/dashboard/auth-polish.module.css';
import { sendResetLink,setNewPassword,signOut } from '@/libs/horizon';
import { supabase } from '@/libs/supabase';
import { passwordError } from '@/libs/registration';
export default function PasswordPage(){
 const [email,setEmail]=useState(''),[pw,setPw]=useState(''),[confirm,setConfirm]=useState(''),[reset,setReset]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[show,setShow]=useState(false),[done,setDone]=useState(false);
 useEffect(()=>{try{const client=supabase();const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'||(event==='SIGNED_IN'&&session))setReset(true);});client.auth.getSession().then(({data})=>{if(data.session)setReset(true);});return()=>subscription.unsubscribe();}catch{}},[]);
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setError('');setMessage('');
   if(reset){const issue=passwordError(pw)||(pw!==confirm?'The two passwords must match.':'');if(issue){setError(issue);return;}}
   setBusy(true);try{if(reset){await setNewPassword(pw);await signOut();setReset(false);setPw('');setConfirm('');setDone(true);setMessage('Password saved. Sign in with your new password and email verification code.');}else{await sendResetLink(email.trim());setMessage('If the address is registered, check your test inbox for a reset link.');}}catch{setError('Unable to complete this request. Please try again later.');}finally{setBusy(false);}
 }
 return <AuthFrame mode="recovery"><div className={styles.icon}>{message?<MailCheck size={24}/>:<KeyRound size={24}/>}</div><div className="hd-eyebrow">ACCOUNT RECOVERY</div><h2>{done?'Password updated':reset?'Choose a new password':message?'Check your inbox':'Forgot your password?'}</h2><p>{done?'Your test profile is ready to access again.':reset?'Choose a unique test password to complete your invitation or password recovery.':message?'Follow the link in your email to continue.':'Enter your registered test email and we’ll send a password reset link.'}</p>
 {error&&<div role="alert" className="hd-alert hd-alert-error">{error}</div>}{message&&<div role="status" className="hd-alert hd-alert-success">{message}</div>}
 {done?<div className="hd-form" style={{marginTop:18}}><Link href="/login" className="hd-btn">Continue to sign in <ArrowRight size={17}/></Link></div>:message&&!reset?<div className="hd-form" style={{marginTop:18}}><button type="button" className="hd-btn" onClick={()=>setMessage('')}>Try another email <ArrowRight size={17}/></button></div>:<form className="hd-form" onSubmit={submit}>
 {!reset?<label className="hd-field">Email address<input required type="email" autoComplete="email" maxLength={254} placeholder="Your test email" value={email} onChange={e=>setEmail(e.target.value)}/></label>:<><label className="hd-field">New password<div className={styles.password}><input required type={show?'text':'password'} autoComplete="new-password" minLength={15} value={pw} onChange={e=>setPw(e.target.value)}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label><p className="hd-muted">Use at least 15 characters and a password you have not used elsewhere.</p><label className="hd-field">Confirm password<input required type={show?'text':'password'} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label></>}
 <button className="hd-btn" disabled={busy} type="submit">{busy?<Loader2 size={18} className={styles.spin}/>:<ArrowRight size={18}/>} {busy?'Please wait…':reset?'Save new password':'Send reset link'}</button></form>}
 <div className="hd-auth-footer"><Link href="/login"><ArrowLeft size={14} style={{display:'inline',verticalAlign:'middle'}}/> Back to sign in</Link></div></AuthFrame>;
}
