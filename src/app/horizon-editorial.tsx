"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";

import ThemeSwitch from "@/components/ThemeSwitch";
import "./horizon-front.css";

import { chapters, photos, pathFor, login, enrollment, photo, stories } from "./horizon-content";
const toolsData:Record<string,[string,string,number,number,(a:number,b:number)=>string]>={
 goal:["Remaining goal ($)","Monthly savings ($)",6000,500,(a,b)=>Math.ceil(a/b)+" months"],
 monthly:["Remaining goal ($)","Months available",6000,12,(a,b)=>money(a/b)+" / month"],
 cashflow:["Monthly income ($)","Monthly expenses ($)",4500,3200,(a,b)=>money(a-b)+" remaining"],
 reserve:["Cash reserve ($)","Monthly expenses ($)",10000,2500,(a,b)=>(a/b).toLocaleString("en-US",{maximumFractionDigits:1})+" months"],
 split:["Total expense ($)","People",180,3,(a,b)=>money(a/b)+" per person"]
};
const money=(n:number)=>n.toLocaleString("en-US",{style:"currency",currency:"USD"});
function Calculator({id}:{id:string}){
 const [la,lb,first,second,calculate]=toolsData[id];
 const [a,setA]=useState(String(first)),[b,setB]=useState(String(second));
 const whole=id==="monthly"||id==="split";
 const valid=a.trim()!==""&&b.trim()!==""&&Number.isFinite(+a)&&Number.isFinite(+b)&&+a>=0&&(id==="cashflow"?+b>=0:+b>0)&&(!whole||Number.isInteger(+b));
 return <div className="fc-tool"><div>{[la,lb].map((_,i)=><label key={i}>{i?lb:la}<input aria-label={i?lb:la} type="number" min={i&&whole?1:0} step={i&&whole?"1":"any"} value={i?b:a} onChange={e=>(i?setB:setA)(e.target.value)}/></label>)}</div><output aria-live="polite">{valid?calculate(+a,+b):"Check your figures"}</output></div>
}
function Jump({href,children}:{href:string;children:React.ReactNode}){
 return href.startsWith("https:")?<a href={href} target="_blank" rel="noopener noreferrer">{children} <ArrowUpRight size={14}/></a>:<Link href={href}>{children} <ArrowRight size={14}/></Link>
}
function HorizonIdentity(){
 return <Link className="hf-wordmark" href="/" aria-label="Horizon Finance US home"><svg viewBox="0 0 44 36" fill="none" aria-hidden="true"><path d="M3 23a19 19 0 0 1 38 0M2 24h40M7 30h30" stroke="currentColor" strokeWidth="3.2"/></svg><span>Horizon<small>Finance US</small></span></Link>
}
export default function HorizonHome({slug}:{slug?:string}){
 const [scrolled,setScrolled]=useState(false);
 useEffect(()=>{const change=()=>setScrolled(window.scrollY>48);change();window.addEventListener("scroll",change,{passive:true});return()=>window.removeEventListener("scroll",change)},[]);
 const chapter=chapters.find(c=>c.id===slug||c.items.some(i=>i[0]===slug));
 const item=chapter?.items.find(i=>i[0]===slug);
 const routePhoto=slug?(photos[slug]??(chapter?[chapter.image,chapter.alt] as const:undefined)):undefined;

 const [open,setOpen]=useState<string|null>(null),[query,setQuery]=useState(""),[publisher,setPublisher]=useState("All");
 const drawer=useRef<HTMLDetailsElement>(null);
 const closeMobile=()=>{if(drawer.current)drawer.current.open=false};
 useEffect(()=>{
   const desktop=window.matchMedia("(min-width: 961px)");
   const outside=(e:PointerEvent)=>{if(!drawer.current?.contains(e.target as Node))closeMobile()};
   const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"&&drawer.current?.open){closeMobile();drawer.current.querySelector("summary")?.focus()}};
   const resize=()=>{closeMobile();setOpen(null)};
   desktop.addEventListener("change",resize);
   document.addEventListener("pointerdown",outside);
   document.addEventListener("keydown",escape);
   return ()=>{desktop.removeEventListener("change",resize);document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape)};
 },[]);
 const header=useRef<HTMLElement>(null);
 useEffect(()=>{function outside(e:PointerEvent){if(!header.current?.contains(e.target as Node))setOpen(null)} function escape(e:KeyboardEvent){if(e.key==="Escape"&&open){document.getElementById("toggle-"+open)?.focus();setOpen(null)}} document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape)}},[open]);
 const active=chapters.find(c=>c.id===open);
 const matches=chapters.flatMap(c=>c.items).filter(i=>(i[1]+" "+i[2]).toLowerCase().includes(query.trim().toLowerCase()));
 return <div className={"fc "+(slug?"fc-subpage":"fc-cover-page")}><a className="fc-skip" href="#main">Skip to content</a>
 <header className={"fc-header "+(!slug&&!scrolled&&!open?"fc-overlay":"fc-solid")} ref={header}><div className="fc-mast"><HorizonIdentity/><span className="fc-spacer"/><a className="fc-find" href={pathFor("finder")}>Find a service</a><ThemeSwitch/><Link className="fc-login" href={login}>Sign in ↗</Link>
 <details ref={drawer} className="fc-mobile"><summary aria-label="Main menu"><Menu className="menu-open" aria-hidden="true"/><X className="menu-close" aria-hidden="true"/></summary>
 <nav aria-label="Mobile navigation" onClick={e=>{if((e.target as Element).closest("a"))closeMobile()}}>
 {chapters.map(c=><details key={c.id}><summary>{c.name}</summary><a href={pathFor(c.id)}>Explore {c.name.toLowerCase()}</a>{c.items.map(i=><a key={i[0]} href={pathFor(i[0])}>{i[1]}</a>)}</details>)}
 <a href={pathFor("news")}>Financial news</a><a href={pathFor("finder")}>Find a service</a><Link href={enrollment}>Register for access</Link>
 </nav></details></div>
 <nav aria-label="Explore Horizon">{chapters.map(c=><button key={c.id} id={"toggle-"+c.id} aria-expanded={open===c.id} aria-controls={open===c.id?"fc-menu":undefined} onClick={()=>setOpen(open===c.id?null:c.id)}>{c.name}<span aria-hidden="true">{open===c.id?"−":"+"}</span></button>)}<a href={pathFor("news")} onClick={()=>setOpen(null)}>Financial news</a></nav>
 {active&&<div id="fc-menu" className="fc-menu"><div><small>{active.name}</small><h2>{active.title}</h2><a href={pathFor(active.id)} onClick={()=>setOpen(null)}>Explore all ↘</a></div><div>{active.items.map(i=><a key={i[0]} href={pathFor(i[0])} onClick={()=>setOpen(null)}>{i[1]} <ArrowRight size={15}/></a>)}</div></div>}</header>
 <main id="main">{!slug&&<section className="fc-hero" id="home"><div><small>Horizon Finance US</small><h1>For the life<br/><em>you’re building.</em></h1><p>Review your balances, follow a transfer, or put a number to your next savings goal.</p><Jump href={login}>Access your account</Jump><a className="fc-secondary" href={pathFor("planning")}>Explore the tools ↓</a></div><figure><img src={photo(20243345,1920)} srcSet={[720,1280,1920,2560].map(w=>photo(20243345,w)+" "+w+"w").join(", ")} sizes="100vw" alt="Friends sitting together outdoors, laughing in the sunshine" fetchPriority="high"/></figure></section>}
 {slug&&routePhoto&&<section className="hf-route-hero"><figure><img src={photo(routePhoto[0],1440)} alt={routePhoto[1]} fetchPriority="high"/></figure><div><Link href="/">Horizon</Link>{chapter&&item&&<> / <Link href={pathFor(chapter.id)}>{chapter.name}</Link></>}<h1>{item?.[1]??chapter?.title??(slug==="news"?"Financial news":"Find a service")}</h1><p>{item?.[2]??chapter?.body??(slug==="news"?"Company reports and earnings releases, direct from the source.":"Search by account, payment method or planning tool.")}</p>
 {item&&chapter?.id!=="planning"&&<Jump href={item[4]}>{item[4]===login?"Sign in to continue":item[3]}</Jump>}</div></section>}
 {item&&chapter?.id==="planning"&&<div className="hf-route-tools"><Calculator id={item[0]}/></div>}
 {(!slug||slug==="finder")&&<section id="finder" className="fc-finder"><label htmlFor="service-search">What brings you here?</label><input id="service-search" type="search" placeholder="Search transfers, savings, password recovery…" value={query} onChange={e=>setQuery(e.target.value)}/>{query.trim()&&<div aria-live="polite">{matches.length?matches.map(i=><a key={i[0]} href={pathFor(i[0])}>{i[1]} ↘</a>):"No matching services. Try a different term."}</div>}</section>}
 {chapters.filter(c=>!slug||c.id===chapter?.id).map(c=><div className={"fc-chapter chapter-"+c.id} key={c.id}>{!slug&&<section id={c.id} className="fc-feature"><figure><img loading="lazy" src={photo(c.image,960)} alt={c.alt}/></figure><div><small>{c.name}</small><h2>{c.title}</h2><p>{c.body}</p><a href={pathFor(c.id)}>{c.id==="planning"?"Open the calculators":"Explore "+c.name.toLowerCase()} ↓</a></div></section>}
 <div className="fc-items">{c.items.filter(i=>i[0]!==slug).map(([id,title,body])=><section key={id} id={id} className="fc-item"><h3><Link href={pathFor(id)}>{title}</Link></h3><p>{body}</p>{c.id==="planning"?<Calculator id={id}/>:<Jump href={pathFor(id)}>Explore {title.toLowerCase()}</Jump>}</section>)}</div></div>)}
 {(!slug||slug==="news")&&<section id="news" className="fc-news"><small>Company reports</small><h2>{slug?"Company releases":"Financial news"}</h2><div className="fc-filters" aria-label="Filter headlines">{["All",...stories.map(s=>s.publisher)].map(p=><button aria-pressed={publisher===p} onClick={()=>setPublisher(p)} key={p}>{p}</button>)}</div><div className="fc-stories">{stories.filter(s=>publisher==="All"||s.publisher===publisher).map(s=><article key={s.url}><img src={photo(s.image,760)} alt={s.alt} loading="lazy"/><small>{s.publisher} · <time dateTime={s.date}>{s.displayDate}</time></small><h3><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></h3><p>{s.summary}</p><Jump href={s.url}>Read release</Jump></article>)}</div></section>}
 <section id="access" className="fc-access"><h2>Ready to sign in?</h2><Jump href={login}>Client sign in</Jump><Jump href={enrollment}>New registration</Jump></section></main><footer><HorizonIdentity/><span>© 2026 Horizon Finance US</span><a href="#main">Back to top ↑</a></footer></div>
}
