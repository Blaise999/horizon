"use client";
import RailIcon from "@/components/dashboard/RailIcon";
import { useEffect,useState,use } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Shell,Status,usd,shortDate } from "@/components/dashboard/Shell";
import { getTransferRecord,type Transfer } from "@/libs/horizon";
import { railLabel } from "@/libs/transfer-engine";
export default function TransferRecordPage({params}:{params:Promise<{id:string}>}){
 const {id}=use(params);const [record,setRecord]=useState<Transfer|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0);
 useEffect(()=>{let live=true;setLoading(true);setError("");setRecord(null);getTransferRecord(id).then(t=>{if(live)setRecord(t)}).catch(e=>{if(live)setError(e instanceof Error?e.message:"Request unavailable.")}).finally(()=>{if(live)setLoading(false)});return()=>{live=false};},[id,revision]);
 useEffect(()=>{if(record?.status!=="pending")return;const timer=setTimeout(()=>setRevision(v=>v+1),15000);return()=>clearTimeout(timer)},[record]);
 return <Shell active="/dashboard/transfers" title="Transfer request status" subtitle="Internal request record — not a payment receipt or proof of settlement.">
  <section className="hd-panel hd-panel-pad"><div className="hd-panel-head"><Link href="/dashboard/transfers" className="hd-link">← All requests</Link><button className="hd-filter" disabled={loading} onClick={()=>setRevision(r=>r+1)}><RefreshCw size={16}/> Refresh status</button></div>
  {loading?<p role="status">Retrieving request…</p>:error?<p className="hd-alert hd-alert-error" role="alert">{error}</p>:record&&<><h2>{record.status==="pending"?"Request submitted":record.status==="approved"?"Internal ledger approval recorded":"Request rejected"}</h2><Status value={record.status}/><dl className="hd-detail-list"><div><dt>Internal reference</dt><dd className="hd-wrap-id">{record.id}</dd></div><div><dt>Requested amount</dt><dd>{usd(record.amount)}</dd></div><div><dt>Method</dt><dd><RailIcon rail={record.rail} asset={record.details?.asset}/>{railLabel(record.rail)}</dd></div><div><dt>Destination label</dt><dd>{record.beneficiary}</dd></div><div><dt>Source ledger</dt><dd>{record.from_account}</dd></div>{record.rail==="crypto"&&<div><dt>Asset / network</dt><dd>{String(record.details.asset||"—")} / <RailIcon rail={record.details.network==="Bitcoin"?"btc":"eth"}/>{String(record.details.network||"—")}</dd></div>}<div><dt>Submitted</dt><dd>{shortDate(record.created_at)}</dd></div><div><dt>Review date</dt><dd>{record.reviewed_at?shortDate(record.reviewed_at):"Awaiting review"}</dd></div><div><dt>Note</dt><dd>{record.note||"None"}</dd></div><div><dt>External settlement</dt><dd>Not connected / not confirmed</dd></div></dl><p className="hd-alert">{record.status==="pending"?"The requested amount has not been deducted. An authorized reviewer must approve the request.":record.status==="approved"&&record.rail==="internal"?"The amount moved between your simulated ledgers.":record.status==="approved"?"The amount was deducted from the internal ledger only. This record does not establish an external payment or crypto withdrawal.":"The request was rejected. No balance was deducted for it."}</p></>}
  <div className="hd-section-actions"><Link className="hd-btn" href="/dashboard/activity">View activity</Link><Link className="hd-filter" href="/dashboard/transfers">New request</Link></div></section>
 </Shell>;
}
