"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import HorizonIdentity from "@/components/HorizonIdentity";
import ThemeSwitch from "@/components/ThemeSwitch";
import "./horizon-home.css";

const services = [
  { title: "Account overview", body: "See checking and savings together. Compare recorded income and spending over three, six or twelve months.", href: "/dashboard/dashboard", action: "View overview" },
  { title: "Account activity", body: "Find an entry by description or narrow the ledger to one account. Each entry shows its date, amount and posting status.", href: "/dashboard/activity", action: "Browse activity" },
  { title: "Transfer requests", body: "Record an amount and recipient, then follow the request from submission to a review decision.", href: "/dashboard/transfers", action: "Track requests" }
];
const chapters = [
  {tab:"Accounts", title:"A closer look", accent:"at your accounts.", body:"Follow checking and savings side by side. Open an entry to see which account changed, when it posted and how it fits into the month.", href:"/dashboard/activity", action:"Explore activity"},
  {tab:"Requests", title:"From submission", accent:"to decision.", body:"Keep the amount, recipient and reference together from the moment you submit. Return to that reference to see the review decision.", href:"/dashboard/transfers", action:"Explore requests"},
  {tab:"Correspondence", title:"Your account", accent:"correspondence.", body:"Read the notice behind an account change. Your inbox keeps review updates together so you can return to the details later.", href:"/notifications", action:"Open inbox"}
];
const reports = [
  {date:"2026-11-12", stamp:"November 12, 2026", title:"The Fed sets its 2027 payments fees", body:"New fees take effect January 1 for services the Reserve Banks provide to banks and credit unions. The announcement also sets out changes to check processing windows.", url:"https://www.federalreserve.gov/newsevents/pressreleases/other20261112a.htm"},
  {date:"2026-07-01", stamp:"July 1, 2026", title:"Cards lead on count. ACH leads on value.", body:"The Federal Reserve’s payments study finds that cards accounted for more than three quarters of U.S. noncash payments by number in 2024. ACH carried nearly three quarters by value.", url:"https://www.federalreserve.gov/newsevents/pressreleases/other20260701a.htm"}
];
export default function Page() {
  const [open, setOpen] = useState(false);
  const [chapter,setChapter] = useState(0);
  const story = chapters[chapter];
  return <div className="hf-site">
    <header className="hf-header"><div className="hf-wrap hf-nav">
      <HorizonIdentity/>
      <nav aria-label="Main navigation" className={open ? "hf-links hf-open" : "hf-links"}>
        <a href="#accounts" onClick={() => setOpen(false)}>Accounts</a>
        <a href="#requests" onClick={() => setOpen(false)}>Request tracking</a>
        <a href="#news" onClick={() => setOpen(false)}>U.S. briefing</a>
        <Link href="/dashboard/support">Support</Link>
        <Link className="hf-mobile-sign" href="/dashboard/loginpage">Sign in</Link>
      </nav>
      <ThemeSwitch/><div className="hf-account"><Link href="/create-account">Create profile</Link><Link className="hf-button" href="/dashboard/loginpage">Sign in <ArrowRight size={16}/></Link></div>
      <button className="hf-menu" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    </div></header>
    <main>
      <section className="hf-hero"><div className="hf-wrap hf-hero-grid">
        <div className="hf-hero-copy"><span className="hf-kicker">Horizon Finance US</span><h1>{story.title}<br/><em>{story.accent}</em></h1><div className="hf-gold-rule"/>
          <p>{story.body}</p>
          <div className="hf-hero-actions"><Link className="hf-button hf-gold-button" href="/create-account">Start registration <ArrowRight size={18}/></Link><Link className="hf-text-button" href={story.href}>{story.action}</Link></div>
        <div className="hf-chapters" role="group" aria-label="Account services">{chapters.map((c,i)=><button type="button" key={c.tab} onClick={()=>setChapter(i)} aria-pressed={i===chapter}>{c.tab}</button>)}</div></div><figure className="hf-hero-photo"><img src="https://images.unsplash.com/photo-1777106800033-60faaaf4f2a3?auto=format&fit=crop&w=1800&q=85" alt="Manhattan skyline at dusk, photographed from across the water" width={1200} height={900} fetchPriority="high"/><figcaption>New York City · Editorial photography by <a href="https://unsplash.com/photos/new-york-city-skyline-at-dusk-with-empire-state-building-u64sw37eHZY" target="_blank" rel="noreferrer">Val Vesa / Unsplash</a>.</figcaption></figure>
      </div></section>
      <section id="accounts" className="hf-section"><div className="hf-wrap"><div className="hf-section-heading"><h2>Account services</h2></div>
        <div className="hf-research-grid">{services.map(s => <article key={s.href}><h3>{s.title}</h3><p>{s.body}</p><Link href={s.href}>{s.action}<ArrowRight size={16}/></Link></article>)}</div>
      </div></section>
      <section id="news" className="hf-section hf-news"><div className="hf-wrap">
        <div className="hf-section-heading"><div><span className="hf-kicker">Financial news</span><h2>U.S. payments briefing</h2></div><a href="https://www.federalreserve.gov/newsevents/pressreleases.htm">Federal Reserve releases ↗</a></div>
        <div className="hf-news-grid">{reports.map(r=><article key={r.date}><time dateTime={r.date}>{r.stamp}</time><h3><a href={r.url}>{r.title}</a></h3><p>{r.body}</p><a className="hf-source-link" href={r.url}>Read the release ↗</a></article>)}</div>
      </div></section>
      <section className="hf-facts"><div className="hf-wrap"><div><h2>Payments in figures</h2><p>U.S. payment activity, by reporting year.</p></div><div><strong>236.6B</strong><p>Noncash payments in 2024.</p><a href={reports[1].url}>Federal Reserve Payments Study ↗</a></div><div><strong>$188.4B</strong><p>Average daily value of commercial FedACH transfers in 2025.</p><a href="https://www.federalreserve.gov/paymentsystems/fedach_yearlycomm.htm">FedACH annual data ↗</a></div></div></section>
      <section id="requests" className="hf-section hf-platform"><div className="hf-wrap hf-about-grid">
        <div><h2>Follow a request</h2><p className="hf-intro">Each request has a reference you can look up later. Approval updates the Horizon ledger. External payment processing is not connected.</p></div>
        <div className="hf-guide-list"><article><div><h3>Pending review</h3><p>Your request has been recorded. Check the recipient, amount and reference in your request history.</p></div></article><article><div><h3>Decision recorded</h3><p>Approved and rejected requests stay in your history. Open Activity to see posted entries separately.</p></div></article><Link className="hf-text-button hf-button" href="/dashboard/transfers">Open request history <ArrowRight size={16}/></Link></div>
      </div></section>
      <section className="hf-section"><div className="hf-wrap hf-about-grid"><div><h2>Messages &amp; support</h2><p className="hf-intro">Read account notices in your inbox. For help with a particular entry, keep its date and reference handy.</p></div><div className="hf-hero-actions"><Link className="hf-button" href="/notifications">Open inbox <ArrowRight size={16}/></Link><Link href="/dashboard/support">Account support</Link></div></div></section>
    </main>
    <footer className="hf-footer"><div className="hf-wrap"><HorizonIdentity light/><div className="hf-footer-bottom"><span>© {new Date().getFullYear()} Horizon Finance US</span><Link href="/dashboard/loginpage">Account sign in</Link></div></div></footer>
  </div>;
}
