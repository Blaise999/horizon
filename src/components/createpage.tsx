'use client';
import EditorialWordmark from '@/components/EditorialWordmark';
import Link from 'next/link';
import { useRef,useState,type FormEvent } from 'react';
import { ArrowLeft,ArrowRight,Check,CheckCircle2,UserRound,Mail,LockKeyhole,ClipboardCheck,Eye,EyeOff,Loader2,BriefcaseBusiness,ReceiptText } from 'lucide-react';
import styles from './enrollment.module.css';
import { registerProfile,resendRegistrationEmail,verifyRegistrationEmail } from '@/app/create-account/register';
import { registrationError,customerDetailsError,passwordError,type Registration } from '@/libs/registration';

const steps=[{title:'Your details',icon:UserRound},{title:'Contact details',icon:Mail},{title:'Employment preferences',icon:BriefcaseBusiness},{title:'Tax tools',icon:ReceiptText},{title:'Password',icon:LockKeyhole},{title:'Review',icon:ClipboardCheck}];
const empty:Registration={product:'checking',first:'',last:'',email:'',phone:'',country:'',password:'',confirmation:'',acknowledged:false};
export default function CreatePage({registrationOpen=false}:{registrationOpen?:boolean}){
 const [form,setForm]=useState<Registration>(empty),[step,setStep]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false),[show,setShow]=useState(false),[message,setMessage]=useState('');
 const [employment,setEmployment]=useState(''),[taxTools,setTaxTools]=useState('');
 const [verificationEmail,setVerificationEmail]=useState('');
 const [code,setCode]=useState('');
 const [codeLength,setCodeLength]=useState(6);
 const [codeNotice,setCodeNotice]=useState('');
 const heading=useRef<HTMLHeadingElement>(null);
 const lastStep=steps.length-1;
 const progress=Math.round((step+1)/steps.length*100);
 function set<K extends keyof Registration>(key:K,value:Registration[K]){setForm(f=>({...f,[key]:value,...(key==='acknowledged'?{}:{acknowledged:false})}));setError('');}
 function go(n:number){setStep(n);setError('');setTimeout(()=>heading.current?.focus(),0);}
 function validate(n:number){
  if(n===0){return [form.first,form.last].every(name=>name.trim().length>0&&name.trim().length<=100&&/\p{L}/u.test(name)&&!/[\p{Cc}<>]/u.test(name))?'':'Enter your first and last names.';}
  if(n===1)return customerDetailsError(form);
  if(n===2||n===3)return '';
  if(n===4)return passwordError(form.password)||(form.password!==form.confirmation?'Passwords do not match.':form.password.toLowerCase().includes(form.email.trim().toLowerCase())?'Choose a password that does not contain your email address.':'');
  return registrationError(form);
 }
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;const problem=validate(step);if(problem){setError(problem);return;}if(step<lastStep){go(step+1);return;}
  if(!registrationOpen){setError('Registration is not currently open.');return;}
  setBusy(true);setError('');try{const r=await registerProfile(form);if(r.error){setError(r.error);return;}if(r.confirmationRequired){setVerificationEmail(form.email.trim());setCodeLength(r.codeLength ?? 6);if(!r.delivered)setError('We could not send the email. Wait a minute, then select Resend code.');}setForm({...empty});setEmployment('');setTaxTools('');}catch{setError('Registration could not be completed. Please try again.');}finally{setBusy(false);}
 }
 async function confirmEmail(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (busy) return;
  setBusy(true);
  setError('');
  setCodeNotice('');
  try {
    const result = await verifyRegistrationEmail(verificationEmail,code);
    if (result.error) { setError(result.error); return; }
    setVerificationEmail('');
    setCode('');
    setMessage('Your email is confirmed. Sign in to continue.');
  } catch {
    setError('Could not verify your email. Try again.');
  } finally {
    setBusy(false);
  }
 }
 async function resendCode() {
  if (busy) return;
  setBusy(true);
  setError('');
  setCodeNotice('');
  try {
    const result = await resendRegistrationEmail(verificationEmail);
    if (result.error) setError(result.error);
    else setCodeNotice('Verification email sent.');
  } catch {
    setError('Could not resend the code. Try again.');
  } finally {
    setBusy(false);
  }
 }
 const Icon=steps[step].icon;
 return <div className={styles.enrollment}>
 <aside className={styles.sidebar}><EditorialWordmark className={styles.brand}/><div className={styles.sideIntro}><h2>Create your profile</h2></div><nav aria-label="Registration steps"><ol className={styles.steps}>{steps.map((s,i)=><li key={s.title}><button type="button" disabled={busy||!!message||!!verificationEmail||i>step} aria-current={i===step?'step':undefined} onClick={()=>go(i)} className={styles.step+' '+(i===step?styles.active:'')}><span className={styles.stepIcon+' '+(i<step?styles.done:'')}>{i<step?<Check size={16}/>:<s.icon size={17}/>}</span><strong>{s.title}</strong></button></li>)}</ol></nav></aside>
 <main className={styles.main}><header className={styles.top}><span><LockKeyhole size={16}/> Registration</span><Link href="/login">Already registered? <strong>Sign in</strong></Link></header><div className={styles.body}>
 {!registrationOpen?<section className={styles.panel}><h1>Registration is not currently open</h1><p className={styles.intro}>Existing members can sign in.</p><Link className={styles.primary} href="/login">Sign in <ArrowRight size={18}/></Link></section>:verificationEmail?<section className={`${styles.panel} ${styles.verificationPanel}`}>
 <div className={styles.sectionIcon}><Mail size={25}/></div>
 <h1>Verify your email</h1>
 <p className={styles.intro}>Enter the {codeLength}-digit code sent to <strong>{verificationEmail}</strong>.</p>
 <form onSubmit={confirmEmail}>
  <label className={styles.field}>Verification code<input className={styles.codeInput} required inputMode="numeric" autoComplete="one-time-code" pattern={`[0-9]{${codeLength}}`} maxLength={codeLength} disabled={busy} value={code} onChange={event=>setCode(event.target.value.replace(/\D/g,''))}/></label>
  {error&&<div className={styles.error} role="alert">{error}</div>}
  {codeNotice&&<p className={styles.intro} role="status">{codeNotice}</p>}
  <div className={styles.actions}>
   <button className={styles.secondary} type="button" disabled={busy} onClick={resendCode}>Resend code</button>
   <button className={styles.primary} type="submit" disabled={busy}>{busy?'Please wait…':'Verify email'} <ArrowRight size={18}/></button>
  </div>
 </form>
 <button className={styles.restartLink} type="button" disabled={busy} onClick={()=>{setVerificationEmail('');setCode('');setCodeNotice('');go(0);}}>Start registration again</button>
 </section>:message?<section className={styles.panel}><div className={styles.successIcon}><CheckCircle2 size={35}/></div><h1>Profile submitted</h1><p role="status" className={styles.intro}>{message}</p><Link className={styles.primary} href="/login">Continue to sign in <ArrowRight size={18}/></Link></section>:<>
 <div className={styles.progressLine}><span>STEP {step+1} OF {steps.length}</span><span>{progress}%</span></div><div className={styles.progress} role="progressbar" aria-label="Registration progress" aria-valuenow={step+1} aria-valuemin={0} aria-valuemax={steps.length}><span style={{width:progress+'%'}}/></div>
 <section className={styles.panel}><div className={styles.sectionIcon}><Icon size={25}/></div><h1 ref={heading} tabIndex={-1}>{steps[step].title}</h1><form onSubmit={submit}><fieldset className={styles.stepFields} disabled={busy}>
 {step===0&&<><div className={styles.inputGrid}><label className={styles.field}>First name<input required autoComplete="given-name" maxLength={100} value={form.first} onChange={e=>set('first',e.target.value)}/></label><label className={styles.field}>Last name<input required autoComplete="family-name" maxLength={100} value={form.last} onChange={e=>set('last',e.target.value)}/></label></div><fieldset className={styles.group}><legend>Account preference</legend><div className={styles.choices}>{(['checking','savings'] as const).map(p=><button key={p} type="button" aria-pressed={form.product===p} className={styles.choice+' '+(form.product===p?styles.selected:'')} onClick={()=>set('product',p)}><span className={styles.choiceMark}>{form.product===p&&<Check size={15}/>}</span><strong>{p==='checking'?'Checking tools':'Savings tools'}</strong></button>)}</div></fieldset></>}
 {step===1&&<><label className={styles.field}>Email address<input type="email" required autoComplete="email" maxLength={254} value={form.email} onChange={e=>set('email',e.target.value)}/></label><label className={styles.field}>Phone number (optional)<input type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={e=>set('phone',e.target.value)}/></label><label className={styles.field}>Country of residence<input required autoComplete="country-name" maxLength={100} value={form.country} onChange={e=>set('country',e.target.value)}/></label></>}
 {step===2&&<><p className={styles.intro}>Optional workspace preferences. These selections stay on this page and are not submitted.</p><label className={styles.field}>Employment tools<select value={employment} onChange={e=>setEmployment(e.target.value)}><option value="">Skip this step</option><option value="salary">Salary planning</option><option value="self-employment">Self-employment planning</option><option value="business">Business income planning</option><option value="general">General planning</option></select></label></>}
 {step===3&&<><p className={styles.intro}>Choose a tax-related workspace topic, if useful. Do not enter tax identification numbers or other personal tax details.</p><label className={styles.field}>Tax tools<select value={taxTools} onChange={e=>setTaxTools(e.target.value)}><option value="">Skip this step</option><option value="calendar">Tax calendar</option><option value="records">Expense organization</option><option value="planning">Tax planning overview</option><option value="general">General resources</option></select></label><p className={styles.hint}>This preference is not submitted or saved.</p></>}
 {step===4&&<><label className={styles.field}>Password<div className={styles.passwordField}><input type={show?'text':'password'} autoComplete="new-password" required minLength={15} value={form.password} onChange={e=>set('password',e.target.value)}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label><p className={styles.passwordHint}>At least 15 characters; use a unique password.</p><label className={styles.field}>Confirm password<input type={show?'text':'password'} autoComplete="new-password" required value={form.confirmation} onChange={e=>set('confirmation',e.target.value)}/></label></>}
 {step===5&&<><dl className={styles.facts}>{[['Name',form.first+' '+form.last],['Email',form.email],['Phone',form.phone||'Not provided'],['Country',form.country],['Preference',form.product]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><label className={styles.checkRow}><input type="checkbox" required checked={form.acknowledged} onChange={e=>set('acknowledged',e.target.checked)}/><span>I confirm that my profile details are correct.</span></label></>}
 </fieldset>{error&&<div className={styles.error} role="alert">{error}</div>}<div className={styles.actions}>{step>0?<button className={styles.secondary} type="button" disabled={busy} onClick={()=>go(step-1)}><ArrowLeft size={18}/> Back</button>:<Link className={styles.secondary} href="/"><ArrowLeft size={18}/> Exit</Link>}<button className={styles.primary} disabled={busy} type="submit">{busy?'Submitting…':step===lastStep?'Send verification code':'Continue'} {busy?<Loader2 className={styles.spin} size={18}/>:<ArrowRight size={18}/>}</button></div></form></section></>}
 <footer className={styles.footer}>Horizon</footer></div></main></div>;
}
