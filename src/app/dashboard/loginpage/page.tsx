"use client";
import { useEffect,useState,type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye,EyeOff,ShieldCheck,LockKeyhole,ArrowRight,Loader2 } from 'lucide-react';
import styles from '@/components/dashboard/auth-polish.module.css';
import { AuthFrame } from '@/components/dashboard/AuthFrame';
import { currentProfile,profileDestination } from '@/libs/horizon';
export default function LoginPage(){
 const router=useRouter();const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[show,setShow]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{currentProfile().then(p=>router.replace(profileDestination(p))).catch(()=>{});},[router]);
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{
 const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok)throw new Error(d.error);try{sessionStorage.setItem('horizon_login_masked',d.emailMasked);}catch{}setPassword('');router.push('/login/verify');
 }catch(e){setError(e instanceof Error?e.message:'Sign in failed.');}finally{setBusy(false);}}
 return <AuthFrame mode="signin"><div className={styles.icon}><LockKeyhole size={24}/></div><div className="hd-eyebrow">TEST PROFILE ACCESS</div><h2>Sign in to Horizon</h2><p>Enter your credentials to receive a six-digit verification code.</p><form className="hd-form" onSubmit={submit}>
 {error&&<div role="alert" className="hd-alert hd-alert-error">{error}</div>}
 <label className="hd-field">Email address<input autoComplete="email" type="email" required maxLength={254} disabled={busy} placeholder="Your test email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <label className="hd-field">Password<div className={styles.password}><input autoComplete="current-password" disabled={busy} type={show?'text':'password'} required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
 <Link className="hd-link" href="/dashboard/forgotpassword">Forgot password?</Link><button className="hd-btn" disabled={busy}>{busy?<Loader2 className={styles.spin} size={18}/>:<ArrowRight size={18}/>} {busy?'Sending code…':'Continue to verification'}</button><p className="hd-muted"><ShieldCheck size={16}/> Never share your verification code with anyone.</p></form><div className="hd-auth-footer">New to Horizon? <Link href="/create-account">Create a test profile</Link></div></AuthFrame>;
}
