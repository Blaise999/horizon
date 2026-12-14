"use client";
import RailIcon from "@/components/dashboard/RailIcon";
import { useEffect,useState,useMemo } from "react";
import Link from "next/link";
import { Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Shell, Empty, usd, shortDate, Status } from "@/components/dashboard/Shell";

import { useWorkspaceProfile } from "@/components/dashboard/useWorkspaceProfile";
import { supabase } from "@/libs/supabase";
import {railLabel} from "@/libs/transfer-engine";
import type { Transaction,Transfer } from "@/libs/horizon";
const PAGE_SIZE=25;
type AccountFilter="all"|"checking"|"savings";
type Row={rail?:string;asset?:unknown;id:string;created_at:string;label:string;amount:number;kind:string;status:string;type:"transaction"|"transfer";detail:string;transferId:string|null};
export default function ActivityPage(){
 const [transfers,setTransfers]=useState<Transfer[]>([]);
 const {profile}=useWorkspaceProfile();
 const [tab,setTab]=useState<"transactions"|"transfers">("transactions"),[account,setAccount]=useState<AccountFilter>("all");
 const [search,setSearch]=useState(""),[query,setQuery]=useState(""),[start,setStart]=useState(""),[end,setEnd]=useState("");
 const [page,setPage]=useState(0),[ledger,setLedger]=useState<{rows:Transaction[];total:number;owner:string}|null>(null),[ledgerError,setLedgerError]=useState(""),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0),[expanded,setExpanded]=useState<string|null>(null);
 useEffect(()=>{const value=new URLSearchParams(window.location.search).get("account");if(value==="checking"||value==="savings")setAccount(value)},[]);
 useEffect(()=>{const timer=window.setTimeout(()=>{setQuery(search.trim());setPage(0)},300);return()=>window.clearTimeout(timer)},[search]);
 const invalidDates=Boolean(start&&end&&start>end);
 useEffect(()=>{
   let live=true;setExpanded(null);setLedger(null);setLedgerError("");
   if(!profile?.id||invalidDates){setLoading(false);return;}
   setLoading(true);
   const fetchRows=async()=>{
     try{
       if(tab==="transfers"){
 let q=supabase().from("transfers").select("*",{count:"exact"}).eq("user_id",profile.id)
 if(account!=="all")q=q.eq("from_account",account)
 const term=query.replace(/[^\p{L}\p{N} -]/gu," ").trim()
 if(term)q=q.or("beneficiary.ilike.*"+term+"*,rail.ilike.*"+term+"*,details->>asset.ilike.*"+term+"*,details->>network.ilike.*"+term+"*")
 if(start)q=q.gte("created_at",start+"T00:00:00Z")
 if(end)q=q.lte("created_at",end+"T23:59:59.999Z")
 const result=await q.order("created_at",{ascending:false}).order("id").range(page*PAGE_SIZE,(page+1)*PAGE_SIZE-1)
 if(result.error)throw result.error
 if(live){setLedgerError("");setTransfers(result.data||[]);setLedger({rows:[],total:result.count??0,owner:profile.id})}
 return
 }
 let req=supabase().from("transactions").select("id,user_id,account_kind,amount,description,category,transfer_id,incoming_transfer_id,created_at,status,posted_at",{count:"exact"}).eq("user_id",profile.id);
       if(account!=="all")req=req.eq("account_kind",account);
       if(query)req=req.ilike("description",`%${query.replace(/[\\%_]/g,"\\$&")}%`);
       if(start)req=req.gte("created_at",`${start}T00:00:00.000Z`);
       if(end)req=req.lte("created_at",`${end}T23:59:59.999Z`);
       const result=await req.order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*PAGE_SIZE,page*PAGE_SIZE+PAGE_SIZE-1);
       if(result.error)throw result.error;
       if(live){setLedgerError("");setLedger({rows:(result.data||[]) as Transaction[],total:result.count??0,owner:profile.id});}
     }catch{if(live)setLedgerError("Could not retrieve ledger entries. Refresh to try again.")}
     finally{if(live)setLoading(false)}
   };void fetchRows();const timer=setInterval(()=>{if(!document.hidden)void fetchRows()},15000);return()=>{live=false;clearInterval(timer)};
 },[profile?.id,tab,account,query,start,end,page,revision,invalidDates]);
 const rows=useMemo<Row[]>(()=>tab==="transactions"?(ledger?.owner===profile?.id?ledger?.rows||[]:[]).map(t=>({id:t.id,created_at:t.created_at,label:t.description,amount:Number(t.amount),kind:t.account_kind,status:t.status,type:"transaction",detail:t.category,transferId:t.transfer_id??t.incoming_transfer_id??null})):(ledger?.owner===profile?.id?transfers:[]).map(t=>({id:t.id,created_at:t.created_at,rail:t.rail,asset:t.details?.asset,label:`${railLabel(t.rail)}${t.rail==="crypto"?" · "+String(t.details?.asset||"")+" / "+String(t.details?.network||""):""} · ${t.beneficiary}`,amount:Number(t.amount),kind:t.from_account,status:t.status,type:"transfer",detail:t.note||"No note supplied",transferId:t.id})),[tab,ledger,profile?.id,transfers]);
 const working=loading;
 const count=ledger?.total;
 return <Shell title="Account activity" subtitle="Review ledger entries and separately track internal transfer requests.">
  <section className="hd-panel hd-panel-pad"><div className="hd-section-tools"><div><h2>Activity records</h2><p className="hd-muted">{tab==="transactions"?"Search and filter the full ledger.":"Search all internal requests by recipient or method."}</p></div><button className="hd-filter" onClick={()=>{setRevision(r=>r+1)}}><RefreshCw size={16}/>Refresh</button></div>
  <div className="hd-filterbar">{(["transactions","transfers"] as const).map(t=><button key={t} aria-pressed={tab===t} className={`hd-filter ${tab===t?"is-selected":""}`} onClick={()=>{setTab(t);setPage(0);setExpanded(null)}}>{t==="transactions"?"Ledger entries":"Transfer requests"}</button>)}</div>
  <div className="hd-activity-filters"><label className="hd-field">Search <span className="hd-search-field"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} maxLength={100} placeholder="Description or beneficiary"/></span></label><label className="hd-field">Account<select value={account} onChange={e=>{setAccount(e.target.value as AccountFilter);setPage(0)}}><option value="all">All records</option><option value="checking">Checking</option><option value="savings">Savings</option></select></label><label className="hd-field">From (UTC)<input type="date" value={start} onChange={e=>{setStart(e.target.value);setPage(0)}}/></label><label className="hd-field">To (UTC)<input type="date" value={end} onChange={e=>{setEnd(e.target.value);setPage(0)}}/></label><button className="hd-filter" onClick={()=>{setStart("");setEnd("");setSearch("");setQuery("");setAccount("all");setPage(0)}}>Clear filters</button></div>
  {invalidDates&&<p className="hd-alert hd-alert-error" role="alert">The start date must not be after the end date.</p>}
  {ledgerError&&<p className="hd-alert hd-alert-error" role="alert">{ledgerError}</p>}
  <div className="hd-activity-count" aria-live="polite">{working?"Retrieving records…":`${count??0} matching records`}</div>
  {!invalidDates&&!working&&(rows.length?<div className="hd-activity-list">{rows.map(r=>{const isOpen=expanded===r.id;return <article className="hd-activity-entry" key={`${r.type}-${r.id}`}><button className="hd-activity-row" aria-expanded={isOpen} onClick={()=>setExpanded(isOpen?null:r.id)}><span><strong>{r.rail&&<RailIcon rail={r.rail} asset={r.asset}/>}{r.label}</strong><small>{shortDate(r.created_at)} · {r.kind} · {r.type==="transfer"?"Request":"Ledger entry"}</small></span><span className="hd-activity-status"><Status value={r.status}/></span><strong className="hd-activity-amount">{r.type==="transfer"||r.status!=="posted"?"Requested: ":""}{usd(r.status!=="posted"?Math.abs(r.amount):r.amount)}</strong>{isOpen?<ChevronUp size={18}/>:<ChevronDown size={18}/>}</button>{isOpen&&<div className="hd-activity-detail"><dl className="hd-detail-list"><div><dt>Internal record ID</dt><dd className="hd-wrap-id">{r.id}</dd></div><div><dt>{r.type==="transfer"?"Request note":"Category"}</dt><dd>{r.detail}</dd></div><div><dt>Recorded at (UTC)</dt><dd>{new Date(r.created_at).toISOString()}</dd></div><div><dt>Type</dt><dd>{r.type==="transfer"?"Internal transfer request":"Internal ledger entry"}</dd></div></dl>{r.transferId&&<Link className="hd-link" href={`/dashboard/transfers/${r.transferId}`}>View request status →</Link>}</div>}</article>})}</div>:<Empty title="No matching records" body="Adjust your filters or refresh to retrieve new entries."/>)}
  {<div className="hd-pagination"><button className="hd-filter" disabled={page===0||working} onClick={()=>setPage(p=>Math.max(0,p-1))}><ChevronLeft size={16}/>Previous</button><span className="hd-muted">Page {page+1}{ledger?` of ${Math.max(1,Math.ceil(ledger.total/PAGE_SIZE))}`:""}</span><button className="hd-filter" disabled={working||!ledger||(page+1)*PAGE_SIZE>=ledger.total} onClick={()=>setPage(p=>p+1)}>Next<ChevronRight size={16}/></button></div>}
  </section><p className="hd-muted hd-section-gap">Ledger entries are internal accounting records. Transfer request approval is not confirmation of an external payment.</p>
 </Shell>;
}
