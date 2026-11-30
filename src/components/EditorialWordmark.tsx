import Link from "next/link";
export default function EditorialWordmark({className="hf-wordmark"}:{className?:string}){
 return <Link className={className} href="/" aria-label="Horizon Finance US home"><svg viewBox="0 0 44 36" fill="none" aria-hidden="true"><path d="M3 23a19 19 0 0 1 38 0M2 24h40M7 30h30" stroke="currentColor" strokeWidth="3.2"/></svg><span>Horizon<small>Finance US</small></span></Link>
}
