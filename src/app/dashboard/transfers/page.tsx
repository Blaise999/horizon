"use client";
import RailIcon from "@/components/dashboard/RailIcon";
import { Suspense,useEffect,useState, type FormEvent } from "react";
import { useSearchParams,useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight,Clock3,Send,ChevronRight,ArrowLeft } from "lucide-react";
import { Shell,Empty,usd,shortDate,Status } from "@/components/dashboard/Shell";
import { useCustomer } from "@/components/dashboard/useCustomer";
import { sendTransferCode,confirmTransfer } from "@/libs/horizon";
import { rails,networks,opposite,railLabel,validateDraft,type TransferDraft } from "@/libs/transfer-engine";
export default function TransfersPage(){
 return <Suspense fallback={<p role="status">Loading transfer methods…</p>}><TransferForm/></Suspense>;
}
function TransferForm(){
 const search=useSearchParams();const router=useRouter();const {data,error:loadError}=useCustomer();const [rail,setRail]=useState("");const [account,setAccount]=useState<"checking"|"savings">("checking");const [name,setName]=useState("");const [amount,setAmount]=useState("");const [note,setNote]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 useEffect(()=>{const chosen=search.get("rail")?.toLowerCase();const symbol=search.get("asset");if(symbol&&Object.hasOwn(networks,symbol))setAsset(symbol);setRail(chosen&&rails.some(x=>x.id===chosen)?chosen:"");},[search]);
 const [stage,setStage]=useState<"form"|"review"|"otp">("form"),[code,setCode]=useState(""),[asset,setAsset]=useState("BTC"),[draft,setDraft]=useState<TransferDraft|null>(null);
 useEffect(()=>{if(data?.accounts.length && !data.accounts.some(a=>a.kind===account))setAccount(data.accounts[0].kind)},[data,account]);
 const destination=opposite(account);
 const missingDestination=rail==="internal"&&!data?.accounts.some(a=>a.kind===destination);
 const [sent,setSent]=useState("");
 const [query,setQuery]=useState("");
 const [status,setStatus]=useState("all");
 const visible=(data?.transfers||[]).filter(t=>(status==="all"||t.status===status)&&[t.beneficiary,t.id,t.rail,railLabel(t.rail),String(t.details?.asset||""),String(t.details?.network||"")].some(value=>value.toLowerCase().includes(query.trim().toLowerCase())));
 const submit=async(e:FormEvent)=>{e.preventDefault();if(busy||data?.profile.view_only)return;setError("");
  if(stage==="form"){
   const next={rail,amount:Number(amount),beneficiary:rail==="internal"?"My "+destination:name.trim(),account,note:note.trim(),asset};
   const invalid=validateDraft(next);if(invalid||!/^\d+(\.\d{1,2})?$/.test(amount.trim())){setError(invalid||"Enter a valid USD amount.");return;}
   const source=data?.accounts.find(a=>a.kind===account);
   if(data?.profile.application_status!=="approved"||!source){setError("An approved account is required.");return;}
   if(missingDestination){setError("Both checking and savings are required.");return;}
   if(Number(source.balance)<next.amount){setError("Insufficient available balance.");return;}
   setDraft(next);setStage("review");return;
  }
  if(!draft)return;setBusy(true);try{
   if(stage==="review"){await sendTransferCode(draft);setSent("Code sent. Check your inbox.");setStage("otp");return;}
   const id=await confirmTransfer(code);window.dispatchEvent(new Event("horizon:inbox-changed"));router.replace(`/dashboard/transfers/${id}`);
  }catch(e){setError(e instanceof Error?e.message:"Could not submit request.");}finally{setBusy(false);}
 };
 const resend=async()=>{
   if(!draft||busy)return;
   setBusy(true);setError("");setCode("");
   setSent("");try{await sendTransferCode(draft);setSent("New code sent. Use the latest email.")}
   catch(e){setError(e instanceof Error?e.message:"Could not resend the code.")}
   finally{setBusy(false)}
 };
 const choose=(id:string)=>{setName("");setAmount("");setNote("");setStage("form");setDraft(null);setCode("");setError("");setRail(id);router.push(id?`/dashboard/transfers?rail=${id}`:"/dashboard/transfers");};
 const edit=()=>{setStage("form");setCode("");setDraft(null);setError("");};
 return <Shell title="Transfers" subtitle="Choose a transfer method, review the details and verify by email.">
 {(error||loadError)&&<div className="hd-alert hd-alert-error" style={{marginBottom:19}}>{error||loadError}</div>}
 {search.get("notice")==="deposits"&&<div className="hd-alert" style={{marginBottom:19}}>Deposits are unavailable. Contact support with any balance questions.</div>}
 <div className="hd-grid2 hd-grid-transfer"><section className="hd-panel hd-panel-pad"><div className="hd-panel-head"><div><div className="hd-panel-title">{rail?railLabel(rail):"Send money"}</div><div className="hd-panel-subtitle">Your balance changes only after approval.</div></div><span className="hd-metric-icon"><Send size={19}/></span></div>{data?.profile.view_only?<p>Transfer requests are paused.</p>:!rail?<div style={{display:"grid",gap:8}}><p className="hd-muted">Choose how you want to send money.</p>{rails.map(r=><button key={r.id} type="button" onClick={()=>choose(r.id)} className="hd-filter" style={{display:"flex",alignItems:"center",gap:14,textAlign:"left",padding:"16px 14px",width:"100%",borderRadius:14}}><span style={{display:"grid",placeItems:"center",width:42,height:42,borderRadius:12,background:"rgba(127,127,127,.10)"}}><RailIcon rail={r.id}/></span><span style={{flex:1,fontWeight:600}}>{r.label}</span><ChevronRight size={18}/></button>)}</div>:<form onSubmit={submit} className="hd-form">
 <div className="hd-muted" aria-live="polite">Step {stage==="form"?1:stage==="review"?2:3} of 3 · {stage==="form"?"Request details":stage==="review"?"Review request":"Email verification"}</div>{stage==="form"&&<fieldset disabled={busy} style={{border:0,padding:0,display:"grid",gap:14}}><button type="button" className="hd-filter" onClick={()=>choose("")} style={{display:"flex",alignItems:"center",gap:8,justifySelf:"start"}}><ArrowLeft size={16}/>All transfer methods</button><div style={{display:"flex",alignItems:"center",gap:12,fontSize:20,fontWeight:600}}><RailIcon rail={rail}/>{railLabel(rail)}</div>
 {rail==="crypto"&&<label className="hd-field"><span><RailIcon rail="crypto" asset={asset}/>{asset==="USDC"&&<RailIcon rail="eth"/>}Asset and network</span><select value={asset} onChange={e=>setAsset(e.target.value)}><option value="BTC">Bitcoin · Bitcoin</option><option value="ETH">Ether · Ethereum</option><option value="USDC">USD Coin · Ethereum</option></select></label>}
 {rail==="crypto"&&<div className="hd-alert">Use a destination nickname. Keep wallet addresses, private keys and recovery phrases out of this request. Enter the amount in USD.</div>}{rail==="internal"?<div className="hd-alert" role="status">{missingDestination?"Contact support to enable both checking and savings.":"Destination: My "+destination+". The amount will move between your accounts after approval."}</div>:<label className="hd-field">{rail==="billpay"?"Biller name":rail==="crypto"?"Destination nickname":["paypal","venmo","cashapp","zelle","revolut","wise","alipay","wechat"].includes(rail)?"Recipient display name":"Beneficiary name"}<input required maxLength={160} value={name} onChange={e=>setName(e.target.value)} placeholder={rail==="crypto"?"Destination nickname":"Recipient name"}/></label>}
 <div className="hd-two"><label className="hd-field">Amount (USD)<input required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/></label><label className="hd-field">From account<select value={account} onChange={e=>setAccount(e.target.value as "checking"|"savings")}>{data?.accounts.map(a=><option key={a.id} value={a.kind}>{a.kind}</option>)}</select></label></div>
 <label className="hd-field">Note (optional)<textarea rows={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="What's this transfer for?"/></label>
 </fieldset>}{stage!=="form"&&draft&&<section className="hd-alert"><strong>Review your request</strong><dl className="hd-detail-list"><div><dt>Method</dt><dd><RailIcon rail={draft.rail} asset={draft.asset}/>{railLabel(draft.rail)}</dd></div><div><dt>From</dt><dd>{draft.account}</dd></div><div><dt>Destination label</dt><dd>{draft.beneficiary}</dd></div><div><dt>Requested amount</dt><dd>{usd(draft.amount)}</dd></div>{draft.rail==="crypto"&&<div><dt>Asset / network</dt><dd>{draft.asset} / <RailIcon rail={draft.asset==="BTC"?"btc":"eth"}/>{networks[draft.asset as keyof typeof networks]}</dd></div>}<div><dt>Note</dt><dd>{draft.note||"None"}</dd></div></dl><p>Check the amount and recipient before continuing.</p></section>}{stage==="otp"&&<><p role="status">{sent}</p><label className="hd-field">Email verification code · expires in 10 minutes<input disabled={busy} required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/></label><button className="hd-filter" type="button" disabled={busy} onClick={()=>void resend()}>Request another code</button></>}{stage!=="form"&&<button className="hd-filter" type="button" disabled={busy} onClick={edit}>Edit request</button>}<button disabled={busy||!data?.accounts.length||missingDestination||(stage==="otp"&&!/^\d{6}$/.test(code))} className="hd-btn" type="submit">{busy?"Please wait…":stage==="otp"?"Confirm and submit":stage==="review"?"Send email verification code":"Review request"}<ArrowLeftRight size={16}/></button></form>}</section>
 <section className="hd-panel hd-panel-pad"><div className="hd-panel-head"><div><div className="hd-panel-title">Your accounts</div><div className="hd-panel-subtitle">Available balances</div></div></div>{data?.accounts.map(a=><div key={a.id} className="hd-list-row"><div><div className="hd-tx-title" style={{textTransform:"capitalize"}}>{a.kind}</div><div className="hd-tx-desc">USD account</div></div><div className="hd-tx-amount">{usd(a.balance)}</div></div>)}
 <div style={{marginTop:28,display:"flex",gap:10,alignItems:"center",color:"#7d8ba2",fontSize:12}}><Clock3 size={17}/>Review and status</div><p className="hd-muted">We’ll notify you when your transfer has been reviewed.</p></section></div>
 <section className="hd-panel hd-panel-pad" style={{marginTop:19}}><div className="hd-panel-head"><div><div className="hd-panel-title">Recent transfers</div><div className="hd-panel-subtitle">Track approval status and amounts</div></div></div><div className="hd-filterbar"><label className="hd-field">Find a request<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Recipient, reference, method or asset"/></label><label className="hd-field">Review status<select value={status} onChange={e=>setStatus(e.target.value)}>{["all","pending","approved","rejected"].map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label></div>{visible.length?<div className="hd-table-wrap"><table className="hd-table"><thead><tr><th>Recipient</th><th>Created</th><th>Method</th><th>Status</th><th style={{textAlign:"right"}}>Amount</th></tr></thead><tbody>{visible.map(t=><tr key={t.id}><td><Link className="hd-link" href={`/dashboard/transfers/${t.id}`}>{t.beneficiary}</Link><div className="hd-muted">{t.id.slice(0,8).toUpperCase()}</div></td><td>{shortDate(t.created_at)}</td><td style={{textTransform:"capitalize"}}><RailIcon rail={t.rail} asset={t.details?.asset}/>{railLabel(t.rail)}{t.rail==="crypto"&&<small> · {String(t.details?.asset||"")} / {String(t.details?.network||"")}</small>}</td><td><Status value={t.status}/></td><td style={{textAlign:"right",fontWeight:800}}>{usd(t.amount)}</td></tr>)}</tbody></table></div>:<Empty title={query||status!=="all"?"No matching requests":"No transfer requests"} body={query||status!=="all"?"Try another recipient, reference or status.":"Submitted requests will appear here."}/>}</section>
 </Shell>;
}
