"use client";
import { useState } from "react";
import Link from "next/link";
import { WalletCards, ArrowRight, RefreshCw, Eye, EyeOff } from "lucide-react";
import { Shell, Empty, usd, shortDate } from "@/components/dashboard/Shell";
import { useCustomer } from "@/components/dashboard/useCustomer";
export default function AccountsPage() {
  const {data,loading,error,refresh}=useCustomer();
  const [selected,setSelected]=useState<string|null>(null),[hidden,setHidden]=useState(false);
  const active=data?.accounts.find(a=>a.id===selected) || data?.accounts[0];
  const recent=(data?.transactions||[]).filter(t=>t.account_kind===active?.kind).slice(0,8);
  return <Shell title="Accounts" subtitle="Manage and review your internal accounting records.">
    <div className="hd-section-tools"><div><h2>Account records</h2><p className="hd-muted">Select a record to inspect its details and recent ledger entries.</p></div><div className="hd-section-actions"><button className="hd-filter" aria-pressed={hidden} onClick={()=>setHidden(!hidden)}>{hidden?<Eye size={16}/>:<EyeOff size={16}/>} {hidden?"Show balances":"Hide balances"}</button><button className="hd-filter" onClick={()=>void refresh()}><RefreshCw size={16}/> Refresh</button></div></div>
    {error&&<p className="hd-alert hd-alert-error" role="alert">{error}</p>}
    {loading&&!data?<p role="status" className="hd-muted">Retrieving account records…</p>:!data?.accounts.length?<Empty title="No account records available" body="Account records will appear after they are created."/>:<div className="hd-account-layout"><div className="hd-account-list">{data.accounts.map(a=><button key={a.id} aria-pressed={active?.id===a.id} className="hd-account-option" onClick={()=>setSelected(a.id)}><WalletCards size={23}/><span><strong>{a.kind==="checking"?"Checking ledger":"Savings ledger"}</strong><small>{a.currency} · Internal record</small><b>{hidden?"••••••":usd(a.balance)}</b></span><ArrowRight size={18}/></button>)}</div>{active&&<section className="hd-panel hd-panel-pad"><div className="hd-panel-head"><div><div className="hd-panel-title">Record details</div><div className="hd-panel-subtitle">Internal ledger · not a deposit account</div></div></div><dl className="hd-detail-list"><div><dt>Type</dt><dd>{active.kind}</dd></div><div><dt>Currency</dt><dd>{active.currency}</dd></div><div><dt>Recorded balance</dt><dd>{hidden?"••••••":usd(active.balance)}</dd></div><div><dt>Internal reference</dt><dd className="hd-wrap-id">{active.id}</dd></div></dl><p className="hd-muted">This reference is an application identifier, not a bank account or routing number.</p><Link className="hd-link" href={`/dashboard/activity?account=${active.kind}`}>View ledger entries →</Link></section>}</div>}
    {active&&<section className="hd-panel hd-panel-pad hd-section-gap"><div className="hd-panel-head"><div><div className="hd-panel-title">Recent entries</div><div className="hd-panel-subtitle">Up to eight entries from the recently loaded ledger records</div></div><Link href={`/dashboard/activity?account=${active.kind}`} className="hd-link">View all →</Link></div>{recent.length?<div className="hd-list">{recent.map(t=><div className="hd-list-row" key={t.id}><div><strong>{t.description}</strong><p className="hd-muted">{shortDate(t.created_at)} · {t.category} · {t.status}</p></div><strong>{t.status!=="posted"&&"Requested: "}{hidden?"••••••":usd(t.status!=="posted"?Math.abs(t.amount):t.amount)}</strong></div>)}</div>:<Empty title="No recent entries" body="Recorded activity will appear here."/>}</section>}
  </Shell>;
}
