"use client";
import {useState,type FormEvent} from "react";
import {generateSeedPreview,summarizeSeedPreview,type SeedRow,type SeedDirection,type SeedAccount} from "@/libs/qa-seed";
import {usd} from "./Shell";
const dayAgo=(n:number)=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
export default function SeedPreview(){
  const [direction,setDirection]=useState<SeedDirection>("both"),[account,setAccount]=useState<SeedAccount>("checking");
  const [count,setCount]=useState("120"),[min,setMin]=useState("4"),[max,setMax]=useState("250");
  const [from,setFrom]=useState(()=>dayAgo(365)),[to,setTo]=useState(()=>dayAgo(0));
  const [rows,setRows]=useState<SeedRow[]>([]),[error,setError]=useState(""),[page,setPage]=useState(0);
  const totals=summarizeSeedPreview(rows),size=25;
  function generate(e:FormEvent){e.preventDefault();setError("");setRows([]);setPage(0);try{setRows(generateSeedPreview({direction,count:Number(count),minAmount:Number(min),maxAmount:Number(max),from,to,accountType:account}));}catch(e){setError(e instanceof Error?e.message:"Invalid fixture parameters.");}}
  return <section className="hd-panel hd-panel-pad" style={{marginTop:20}}>
    <div className="hd-panel-head"><div><div className="hd-panel-title">Generate transaction fixtures</div><div className="hd-panel-subtitle">Ridgeford-style configurable QA preview · USD</div></div></div>
    <div className="hd-alert" style={{marginBottom:18}}>SYNTHETIC DATA ONLY. This browser-only preview never writes to customer records, posts transactions, changes balances or sends notifications. Closing this tab clears the generated data.</div>
    <form className="hd-form" onSubmit={generate}>
      <div className="hd-two"><label className="hd-field">Direction<select value={direction} onChange={e=>setDirection(e.target.value as SeedDirection)}><option value="both">Both</option><option value="sent">Sent</option><option value="received">Received</option></select></label><label className="hd-field">Account type<select value={account} onChange={e=>setAccount(e.target.value as SeedAccount)}><option value="checking">Checking</option><option value="savings">Savings</option></select></label></div>
      <label className="hd-field">Count (1–2,000)<input required type="number" min="1" max="2000" step="1" value={count} onChange={e=>setCount(e.target.value)}/></label>
      <div className="hd-two"><label className="hd-field">Minimum amount (illustrative USD)<input required type="number" min="0.01" max="1000000" step="0.01" value={min} onChange={e=>setMin(e.target.value)}/></label><label className="hd-field">Maximum amount (illustrative USD)<input required type="number" min="0.01" max="1000000" step="0.01" value={max} onChange={e=>setMax(e.target.value)}/></label></div>
      <div className="hd-two"><label className="hd-field">From (UTC)<input required type="date" max={dayAgo(0)} value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="hd-field">To (UTC)<input required type="date" max={dayAgo(0)} value={to} onChange={e=>setTo(e.target.value)}/></label></div>
      {error&&<div role="alert" className="hd-alert hd-alert-error">{error}</div>}
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="hd-btn" type="submit">Generate preview</button><button className="hd-btn hd-btn-light" type="button" onClick={()=>{setRows([]);setError("");setPage(0);}}>Clear preview</button></div>
    </form>
    {rows.length>0&&<div style={{marginTop:20}}><div className="hd-alert" aria-live="polite">{rows.length} synthetic rows · Illustrative credits {usd(totals.credits)} · Illustrative debits {usd(totals.debits)} · Illustrative net {usd(totals.net)}. No customer balance changed.</div>
      <div className="hd-table-wrap"><table className="hd-table"><thead><tr><th>Date (UTC)</th><th>Description</th><th>Account / rail</th><th>Illustrative amount</th><th>Illustrative notice (not sent)</th></tr></thead><tbody>{rows.slice(page*size,(page+1)*size).map(r=><tr key={r.id}><td>{r.created_at.slice(0,10)}</td><td>{r.description}</td><td>{r.account_kind} / {r.rail}</td><td>{usd(r.amount)}</td><td>{r.notification}</td></tr>)}</tbody></table></div>
      <div className="hd-pagination"><button className="hd-filter" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page+1} of {Math.ceil(rows.length/size)}</span><button className="hd-filter" disabled={(page+1)*size>=rows.length} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>}
  </section>;
}
