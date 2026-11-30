"use client";
import { useEffect,useState,type FormEvent } from 'react';
import { Fingerprint,Eye,EyeOff,LockKeyhole,Loader2 } from 'lucide-react';
import { startAuthentication,startRegistration } from '@simplewebauthn/browser';
import { AuthFrame } from '@/components/dashboard/AuthFrame';
import styles from '@/components/dashboard/auth-polish.module.css';
import { supabase,throwOnError } from '@/libs/supabase';
import { currentProfile } from '@/libs/horizon';

async function api(body:object,token?:string){
 const r=await fetch('/api/auth/admin-passkey',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
 const d=await r.json();if(!r.ok)throw new Error(d.error||'Verification failed.');return d;
}
export default function AdminLogin(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[existing,setExisting]=useState(false);
 useEffect(()=>{currentProfile().then(p=>{if(p.role==='admin'){setExisting(true);setEmail(p.email);}}).catch(()=>{});},[]);
 async function login(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');setMessage('');
 try{
 const d=await api({action:'login-start',email,password});
 setPassword('');
 const response=await startAuthentication({optionsJSON:d.options});
 const session=await api({action:'login-finish',response});
 throwOnError(await supabase().auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token}));
 const p=await currentProfile();if(p.role!=='admin'){await supabase().auth.signOut();throw new Error('Administrator access required.');}
 window.location.assign('/Admin');
 }catch(e){setError(e instanceof Error?e.message:'Device verification failed.');}finally{setBusy(false);}
 }
 async function enroll(){if(busy)return;setBusy(true);setError('');setMessage('');
 try{
 const {data}=await supabase().auth.getSession();const token=data.session?.access_token;
 if(!token)throw new Error('A recent verified administrator session is required.');
 const d=await api({action:'enroll-start'},token);
 const response=await startRegistration({optionsJSON:d.options});
 await api({action:'enroll-finish',id:d.id,response},token);
 await supabase().auth.signOut({scope:'local'});setExisting(false);setPassword('');setMessage('Passkey registered. Sign in with your password and this device.');
 }catch(e){setError(e instanceof Error?e.message:'Could not register device.');}finally{setBusy(false);}
 }
 return <AuthFrame mode="signin"><div className={styles.icon}><LockKeyhole size={24}/></div><h2>Administrator sign in</h2><p>Use your password and registered device.</p>
 {error&&<div role="alert" className="hd-alert hd-alert-error">{error}</div>}
 {message&&<p role="status">{message}</p>}
 <form className="hd-form" onSubmit={login}>
 <label className="hd-field">Email address<input type="email" autoComplete="username" required maxLength={254} disabled={busy} value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <label className="hd-field">Password<div className={styles.password}><input type={show?'text':'password'} autoComplete="current-password" required disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
 <button className="hd-btn" disabled={busy}>{busy?<Loader2 className={styles.spin} size={18}/>:<Fingerprint size={18}/>} {busy?'Verifying…':'Continue with device'}</button>
 </form>
 {existing&&<div className="hd-auth-footer"><button type="button" className="hd-btn" disabled={busy} onClick={enroll}><Fingerprint size={18}/> Register this device</button><p>Requires a recently verified administrator session.</p></div>}
 </AuthFrame>;
}
