"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { WalletCards, ArrowRight, RefreshCw, Eye, EyeOff } from "lucide-react";
import { Shell, Empty, usd, shortDate } from "@/components/dashboard/Shell";
import { useCustomer } from "@/components/dashboard/useCustomer";
export default function AccountsPage() {
  const {data,loading,error,refresh}=useCustomer();
  const [selected,setSelected]=useState<string|null>(null),[hidden,setHidden]=useState(false);
  useEffect(()=>{setSelected(new URLSearchParams(window.location.search).get("account"))},[]);
  const active=data?.accounts.find(a=>a.id===selected||a.kind===selected) || data?.accounts[0];
  const recent=(data?.transactions||[]).filter(t=>t.account_kind===active?.kind).slice(0,8);
  return <Shell title="Accounts" subtitle="View balances and recent transactions.">
    <div className="hd-section-tools"><div><h2>Your accounts</h2><p className="hd-muted">Select an account to see its activity.</p></div><div className="hd-section-actions"><button className="hd-filter" aria-pressed={hidden} onClick={()=>setHidden(!hidden)}>{hidden?<Eye size={16}/>:<EyeOff size={16}/>} {hidden?"Show balances":"Hide balances"}</button><button className="hd-filter" onClick={()=>void refresh()}><RefreshCw size={16}/> Refresh</button></div></div>
    {error&&<p className="hd-alert hd-alert-error" role="alert">{error}</p>}
    {loading&&!data?<p role="status" className="hd-muted">Loading accounts…</p>:!data?.accounts.length?<Empty title="No accounts yet" body="Your accounts will appear here after approval."/>:<div className="hd-account-layout"><div className="hd-account-list">{data.accounts.map(a=><button key={a.id} aria-pressed={active?.id===a.id} className="hd-account-option" onClick={()=>setSelected(a.id)}><WalletCards size={23}/><span><strong>{a.kind==="checking"?"Checking":"Savings"}</strong><small>{a.currency}</small><b>{hidden?"••••••":usd(a.balance)}</b></span><ArrowRight size={18}/></button>)}</div>{active&&<section className="hd-panel hd-panel-pad"><div className="hd-panel-head"><div><div className="hd-panel-title">Account details</div><div className="hd-panel-subtitle">Balance and account information</div></div></div><dl className="hd-detail-list"><div><dt>Type</dt><dd>{active.kind}</dd></div><div><dt>Currency</dt><dd>{active.currency}</dd></div><div><dt>Current balance</dt><dd>{hidden?"••••••":usd(active.balance)}</dd></div><div><dt>Account reference</dt><dd className="hd-wrap-id">{active.id}</dd></div></dl><p className="hd-muted">Use this reference when contacting support.</p><Link className="hd-link" href={`/dashboard/activity?account=${active.kind}`}>View transactions</Link></section>}</div>}
    {active&&<section className="hd-panel hd-panel-pad hd-section-gap"><div className="hd-panel-head"><div><div className="hd-panel-title">Recent transactions</div><div className="hd-panel-subtitle">Your eight most recent transactions</div></div><Link href={`/dashboard/activity?account=${active.kind}`} className="hd-link">View all</Link></div>{recent.length?<div className="hd-list">{recent.map(t=><div className="hd-list-row" key={t.id}><div><strong>{t.description}</strong><p className="hd-muted">{shortDate(t.created_at)} · {t.category==="Internal transfer"?"Between accounts":t.category} · {t.status}</p></div><strong>{t.status!=="posted"&&"Requested: "}{hidden?"••••••":usd(t.status!=="posted"?Math.abs(t.amount):t.amount)}</strong></div>)}</div>:<Empty title="No recent transactions" body="Your transactions will appear here."/>}</section>}
  </Shell>;
}
