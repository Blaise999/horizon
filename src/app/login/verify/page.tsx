"use client";
import { useEffect,useState,type FormEvent } from 'react';
import Link from 'next/link';
import { MailCheck, Loader2, ArrowRight } from 'lucide-react';
import styles from '@/components/dashboard/auth-polish.module.css';
import { AuthFrame } from '@/components/dashboard/AuthFrame';
import { supabase,throwOnError } from '@/libs/supabase';
import { currentProfile,profileDestination } from '@/libs/horizon';
export default function VerifyPage(){
 const [masked,setMasked]=useState(''),[code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{try{setMasked(sessionStorage.getItem('horizon_login_masked')||'');}catch{}},[]);
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setError('');setBusy(true);try{
 const r=await fetch('/api/auth/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});const d=await r.json();if(!r.ok)throw new Error(d.error);throwOnError(await supabase().auth.setSession({access_token:d.access_token,refresh_token:d.refresh_token}));const profile=await currentProfile();try{sessionStorage.removeItem('horizon_login_masked');}catch{}window.location.assign(profileDestination(profile));
 }catch(e){setError(e instanceof Error?e.message:'Verification failed.');setCode('');setBusy(false);}}
 return <AuthFrame mode="verify"><div className={styles.icon}><MailCheck size={24}/></div><div className="hd-eyebrow">SECURITY CHECK</div><h2>Check your email</h2><p>Enter the six-digit code sent to {masked||'your email address'}. The code expires in ten minutes.</p><form className="hd-form" onSubmit={submit}>{error&&<div role="alert" className="hd-alert hd-alert-error">{error}</div>}<label className="hd-field">Verification code<input autoFocus autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} style={{textAlign:'center',fontSize:28,letterSpacing:10}}/></label><button className="hd-btn" disabled={busy||code.length!==6}>{busy?<Loader2 className={styles.spin} size={18}/>:<ArrowRight size={18}/>} {busy?'Verifying…':'Verify and sign in'}</button></form><div className="hd-auth-footer"><Link href="/dashboard/loginpage">Back / request a new code</Link></div></AuthFrame>;
}
