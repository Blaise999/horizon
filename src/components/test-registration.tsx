"use client";
import Link from 'next/link';
import { useState,type FormEvent } from 'react';
import { Eye,EyeOff } from 'lucide-react';
import { AuthFrame } from '@/components/dashboard/AuthFrame';
import { registerProfile } from '@/app/create-account/register';
import { registrationError,type Registration } from '@/libs/registration';
const initial:Registration={product:'checking',first:'',last:'',email:'',phone:'',country:'',password:'',confirmation:'',acknowledged:false,referral:''};
export default function TestRegistration(){
 const [form,setForm]=useState(initial),[error,setError]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[show,setShow]=useState(false),[showReferral,setShowReferral]=useState(false);
 function change<K extends keyof Registration>(key:K,value:Registration[K]){setForm(prev=>({...prev,[key]:value}));setError('');}
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;const issue=registrationError(form);if(issue){setError(issue);return;}setBusy(true);try{const result=await registerProfile(form);if(result.error){setError(result.error);return;}setForm(initial);setMessage(result.confirmationRequired?'Check your email to confirm your address. Then sign in with your password and email verification code to view your application.':'Your application has been submitted. Sign in with your password and email verification code to check its status.');}catch{setError('Could not complete registration. Please check your email before trying again.');}finally{setBusy(false);}}
 return <AuthFrame>{message?<><h2>Application started</h2><p role="status">{message}</p><Link className="hd-btn" href="/login">Continue to sign in</Link></>:<><div className="hd-eyebrow">OPEN AN ACCOUNT</div><h2>Create your Horizon profile</h2><p>Development only. Use fictional applicant details, a dedicated inbox you control, and a unique password. This does not open a real bank account.</p><form className="hd-form" onSubmit={submit}>
 {error&&<div role="alert" className="hd-alert hd-alert-error">{error}</div>}
 <label className="hd-field">Account type<select value={form.product} onChange={e=>change('product',e.target.value as Registration['product'])}><option value="checking">Checking · USD</option><option value="savings">Savings · USD</option></select></label>
 <div className="hd-two"><label className="hd-field">First name<input required maxLength={100} autoComplete="given-name" value={form.first} onChange={e=>change('first',e.target.value)}/></label><label className="hd-field">Last name<input required maxLength={100} autoComplete="family-name" value={form.last} onChange={e=>change('last',e.target.value)}/></label></div>
 <label className="hd-field">Email address<input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={e=>change('email',e.target.value)}/></label>
 <label className="hd-field">Phone (optional)<input type="tel" maxLength={40} autoComplete="tel" value={form.phone} onChange={e=>change('phone',e.target.value)}/></label>
 <label className="hd-field">Country of residence<input required maxLength={100} autoComplete="country-name" value={form.country} onChange={e=>change('country',e.target.value)}/></label>
 <label className="hd-field">Password (15 characters minimum)<div style={{position:'relative'}}><input required type={show?'text':'password'} minLength={15} autoComplete="new-password" value={form.password} onChange={e=>change('password',e.target.value)} style={{paddingRight:44}}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)} style={{position:'absolute',right:13,top:13,border:0,background:'none',cursor:'pointer'}}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
 <label className="hd-field">Confirm password<input required type={show?'text':'password'} autoComplete="new-password" value={form.confirmation} onChange={e=>change('confirmation',e.target.value)}/></label>
 <button type="button" className="hd-btn hd-btn-light hd-btn-sm" onClick={()=>setShowReferral(v=>!v)} aria-expanded={showReferral}>{showReferral?'Hide referral code':'I have a referral code'}</button>
 {showReferral&&<label className="hd-field">Referral code (optional)<input maxLength={80} autoComplete="off" value={form.referral||''} onChange={e=>change('referral',e.target.value)}/><span className="hd-muted">An unrecognized code does not prevent registration.</span></label>}
 <label><input type="checkbox" required checked={form.acknowledged} onChange={e=>change('acknowledged',e.target.checked)}/> I confirm my details and understand that this is an application subject to review.</label>
 <button className="hd-btn" disabled={busy}>{busy?'Submitting…':'Start application'}</button></form><div className="hd-auth-footer">Already registered? <Link href="/login">Sign in</Link></div></>}</AuthFrame>;
}
