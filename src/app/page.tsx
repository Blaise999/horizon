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
export default function Page() {
  const [open, setOpen] = useState(false);
  return <div className="hf-site">
    <header className="hf-header"><div className="hf-wrap hf-nav">
      <HorizonIdentity/>
      <nav aria-label="Main navigation" className={open ? "hf-links hf-open" : "hf-links"}>
        <a href="#accounts" onClick={() => setOpen(false)}>Accounts</a>
        <a href="#requests" onClick={() => setOpen(false)}>Request tracking</a>
        <Link href="/dashboard/support">Support</Link>
        <Link className="hf-mobile-sign" href="/dashboard/loginpage">Sign in</Link>
      </nav>
      <ThemeSwitch/><div className="hf-account"><Link href="/create-account">Create profile</Link><Link className="hf-button" href="/dashboard/loginpage">Sign in <ArrowRight size={16}/></Link></div>
      <button className="hf-menu" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    </div></header>
    <main>
      <section className="hf-hero"><div className="hf-wrap hf-hero-grid">
        <div className="hf-hero-copy"><h1>Your account<br/><em>at a glance.</em></h1><div className="hf-gold-rule"/>
          <p>See what came in, what went out and which requests still need attention. Horizon brings your balances, activity and messages together.</p>
          <div className="hf-hero-actions"><Link className="hf-button hf-gold-button" href="/dashboard/dashboard">Open dashboard <ArrowRight size={18}/></Link><Link className="hf-text-button" href="/create-account">Create a profile</Link></div>
        </div><figure className="hf-hero-photo"><img src="https://images.unsplash.com/photo-1777106800033-60faaaf4f2a3?auto=format&fit=crop&w=1800&q=85" alt="Manhattan skyline at dusk, photographed from across the water" width={1200} height={900} fetchPriority="high"/><figcaption>New York City · Editorial photography by <a href="https://unsplash.com/photos/new-york-city-skyline-at-dusk-with-empire-state-building-u64sw37eHZY" target="_blank" rel="noreferrer">Val Vesa / Unsplash</a>.</figcaption></figure>
      </div></section>
      <section id="accounts" className="hf-section"><div className="hf-wrap"><div className="hf-section-heading"><h2>Account services</h2></div>
        <div className="hf-research-grid">{services.map(s => <article key={s.href}><h3>{s.title}</h3><p>{s.body}</p><Link href={s.href}>{s.action}<ArrowRight size={16}/></Link></article>)}</div>
      </div></section>
      <section id="requests" className="hf-section hf-platform"><div className="hf-wrap hf-about-grid">
        <div><h2>Follow a request</h2><p className="hf-intro">Each request has a reference you can look up later. Approval updates the Horizon ledger. External payment processing is not connected.</p></div>
        <div className="hf-guide-list"><article><div><h3>Pending review</h3><p>Your request has been recorded. Check the recipient, amount and reference in your request history.</p></div></article><article><div><h3>Decision recorded</h3><p>Approved and rejected requests stay in your history. Open Activity to see posted entries separately.</p></div></article><Link className="hf-text-button hf-button" href="/dashboard/transfers">Open request history <ArrowRight size={16}/></Link></div>
      </div></section>
      <section className="hf-section"><div className="hf-wrap hf-about-grid"><div><h2>Messages &amp; support</h2><p className="hf-intro">Read account notices in your inbox. For help with a particular entry, keep its date and reference handy.</p></div><div className="hf-hero-actions"><Link className="hf-button" href="/notifications">Open inbox <ArrowRight size={16}/></Link><Link href="/dashboard/support">Account support</Link></div></div></section>
    </main>
    <footer className="hf-footer"><div className="hf-wrap"><HorizonIdentity light/><div className="hf-footer-bottom"><span>© {new Date().getFullYear()} Horizon Finance US</span><Link href="/dashboard/loginpage">Account sign in</Link></div></div></footer>
  </div>;
}
