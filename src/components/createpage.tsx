"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { AuthFrame } from "@/components/dashboard/AuthFrame";
import { registerProfile } from "@/app/create-account/register";
import { registrationError, type Registration } from "@/libs/registration";

const stages = ["Personal details", "Sign-in security", "Review details"];
const initial: Registration = {product:"checking",first:"",last:"",email:"",password:"",confirmation:"",acknowledged:false};
export default function CreatePage() {
  const [step,setStep] = useState(1);
  const [form,setForm] = useState(initial);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const submitting = useRef(false);
  function change(key: keyof Registration, value: string | boolean) {
    setForm(prev => ({...prev, acknowledged:false, [key]:value}));
    setError("");
  }
  function navigate(next: number) {
    setError(""); setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    const issue = registrationError(form,step);
    if (issue) { setError(issue); return; }
    if (step < 3) { navigate(step+1); return; }
    submitting.current=true; setBusy(true);
    try {
      const result = await registerProfile(form);
      if (result.error) { setError(result.error); return; }
      setMessage(result.confirmationRequired ? "Check your inbox to confirm your email. Sign in to see your application status." : "Your application has been submitted for review. Sign in to check its status.");
      setForm(initial);
    } catch { setError("We could not confirm the result. Check your email before trying again."); }
    finally { submitting.current=false; setBusy(false); }
  }
  return <AuthFrame>{message ? <><h2>Registration submitted</h2><p role="status">{message}</p><Link className="hd-btn" href="/dashboard/loginpage">Continue to sign in</Link></> : <>
    <div className="hd-eyebrow">Registration · Step {step} of 3</div>
    <progress aria-label="Registration progress" value={step} max={3} style={{width:"100%",height:5,accentColor:"#916f39"}}/>
    <h2 ref={heading} tabIndex={-1}>{stages[step-1]}</h2>
    <form className="hd-form" onSubmit={submit}>
      {step===1 && <><p>Choose the account type you want to request and enter your legal name.</p><label className="hd-field">Account type<select value={form.product} onChange={e=>change("product",e.target.value)}><option value="checking">Checking</option><option value="savings">Savings</option></select></label><div className="hd-two">
        <label className="hd-field">First name<input required maxLength={100} autoComplete="given-name" value={form.first} onChange={e=>change("first",e.target.value)}/></label>
        <label className="hd-field">Last name<input required maxLength={100} autoComplete="family-name" value={form.last} onChange={e=>change("last",e.target.value)}/></label>
      </div><label className="hd-field">Email address<input type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={e=>change("email",e.target.value)}/></label></>}
      {step===2 && <><p>Choose a unique passphrase with at least 15 characters. You can paste one from a password manager.</p>
        <label className="hd-field">Password<input required type="password" autoComplete="new-password" minLength={15} value={form.password} onChange={e=>change("password",e.target.value)}/></label>
        <label className="hd-field">Confirm password<input required type="password" autoComplete="new-password" value={form.confirmation} onChange={e=>change("confirmation",e.target.value)}/></label></>}
      {step===3 && <><dl><dt>Requested account</dt><dd>{form.product}</dd><dt>Name</dt><dd>{form.first.trim()} {form.last.trim()}</dd><dt>Email address</dt><dd style={{overflowWrap:"anywhere"}}>{form.email.trim()}</dd></dl>
        <button type="button" disabled={busy} className="hd-btn hd-btn-light" onClick={()=>navigate(1)}>Edit personal details</button>
        <label><input type="checkbox" required checked={form.acknowledged} onChange={e=>change("acknowledged",e.target.checked)}/> I have reviewed my account selection and personal details.</label></>}
      {error && <div role="alert" className="hd-alert hd-alert-error">{error}</div>}
      <button className="hd-btn" type="submit" disabled={busy}>{busy?"Submitting…":step===3?"Submit registration":"Continue"}</button>
      {step>1 && <button className="hd-btn hd-btn-light" type="button" disabled={busy} onClick={()=>navigate(step-1)}>Back</button>}
    </form><div className="hd-auth-footer">Already registered? <Link href="/dashboard/loginpage">Sign in</Link></div>
  </>}</AuthFrame>;
}
