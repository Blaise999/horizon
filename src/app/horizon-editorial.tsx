"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import HorizonIdentity from "@/components/HorizonIdentity";
import ThemeSwitch from "@/components/ThemeSwitch";
import "./horizon-front.css";

const login = "/dashboard/loginpage";
const enrollment = "/create-account";
const photo = (id:number,width:number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

const stories = [
  {publisher:"Walmart", date:"2026-11-19", displayDate:"Nov 19, 2026", title:"Walmart lifts its full-year outlook as online sales grow 17%", summary:"Quarterly revenue reached $188.8 billion, with U.S. online sales up 23% from a year earlier.", image:5498236, alt:"Shoppers with carts in a grocery aisle", url:"https://stock.walmart.com/sec-filings/all-sec-filings/content/0000104169-26-000168/earningsreleasefy27q3.htm"},
  {publisher:"Mastercard", date:"2026-10-29", displayDate:"Oct 29, 2026", title:"Mastercard’s quarterly revenue rises 14% to $9.8 billion", summary:"The payments company recorded $4.6 billion in net income for the third quarter.", image:7621131, alt:"Hands holding a payment card at a checkout terminal", url:"https://investor.mastercard.com/files/content_files/3Q26-Mastercard-Earnings-Release.pdf"},
  {publisher:"Visa", date:"2026-10-27", displayDate:"Oct 27, 2026", title:"Visa publishes its fourth-quarter and full-year results", summary:"Visa released its fiscal 2026 earnings materials and held a webcast to discuss the year’s performance.", image:259200, alt:"Close-up of payment cards beside a wallet", url:"https://investor.visa.com/news/news-details/2026/Visa-Fiscal-Fourth-Quarter-and-Full-Year-2026-Financial-Results/default.aspx"}
];

type Item = [id:string, title:string, body:string, action:string, href:string];
type Chapter = {id:string;name:string;title:string;body:string;image:number;alt:string;items:Item[]};
const dash="/dashboard";
const chapters:Chapter[]=[
 {id:"personal",name:"Personal",title:"Your everyday accounts",body:"Start with the account you use most. Balances, entries and requests are available after sign-in.",image:36276097,alt:"Front steps of a New York brownstone",items:[
 ["checking","Checking","Find your checking balance and the entries behind it.","View checking",login],
 ["savings","Savings","Keep the money you set aside in view.","View savings",login],
 ["overview","Account overview","See your accounts and recent activity together.","Open overview",login],
 ["activity","Activity finder","Search your history by description and narrow it by account.","Search activity",login],
 ["profile","Contact details","Review the name and phone number on your profile.","Edit details",login]]},
 {id:"payments",name:"Payments",title:"Follow the money",body:"Choose the right request and follow its progress from your dashboard.",image:7621131,alt:"A customer presents a payment card at a terminal",items:[
 ["domestic","Domestic requests","Choose ACH for a U.S. bank transfer request.","Choose ACH",login],
 ["wire","Wire requests","Select wire and enter the recipient and amount for review.","Choose wire",login],
 ["international","International requests","Start a request for an overseas recipient.","Choose international",login],
 ["assets","Digital asset requests","Select an asset and network when preparing your request.","Choose digital assets",login],
 ["tracking","Request tracker","Find a reference and see whether its review is pending, approved or declined.","Track a request",login]]},
 {id:"planning",name:"Planning tools",title:"Run the numbers",body:"Use your own figures. Each result updates as you type, and your entries stay in this browser session.",image:6962993,alt:"A woman works through figures with a notebook and calculator",items:[
 ["goal","Savings timeline","How many months until you reach your target?","",""],
 ["monthly","Monthly contribution","How much would you need to set aside each month?","",""],
 ["cashflow","Monthly cash flow","See what remains after your monthly expenses.","",""],
 ["reserve","Reserve coverage","How long could your reserve cover your expenses?","",""],
 ["split","Split an expense","Divide a shared cost evenly across a group.","",""]]},
 {id:"companies",name:"Market desk",title:"Inside the companies",body:"Follow the companies behind the headlines, from the checkout counter to the trading floor.",image:34164498,alt:"Two café owners behind their shop counter",items:[
 ["retail","Retail earnings","Walmart’s filings cover store sales, digital orders and operating margins.","Walmart investor relations","https://stock.walmart.com/"],
 ["networks","Payment networks","Explore Mastercard’s quarterly results and investor presentations.","Mastercard investor relations","https://investor.mastercard.com/"],
 ["visa","Visa earnings","Find Visa’s financial statements and earnings webcasts by quarter.","Visa quarterly earnings","https://investor.visa.com/financial-information/quarterly-earnings/"],
 ["filings","Company filings","Look up a U.S. public company by name or ticker.","Search SEC filings","https://www.sec.gov/edgar/search/"],
 ["rates","Treasury yields","Look up the Treasury’s published daily rates by maturity.","View Treasury rates","https://home.treasury.gov/resource-center/data-chart-center/interest-rates"]]},
 {id:"security",name:"Security",title:"Control your access",body:"Review your sign-in details and manage the sessions connected to your profile.",image:5108585,alt:"Street signs in New York’s financial district",items:[
 ["center","Security center","See verification status and authentication details for your signed-in account.","Review security",login],
 ["sessions","Session controls","Revoke refresh access for other sessions from the security center.","Manage sessions",login],
 ["recovery","Password recovery","Start a password reset using your registered email address.","Recover access",dash+"/forgotpassword"],
 ["notices","Account notices","Read new messages and revisit previous account updates.","Read messages",login],
 ["help","Contact support","Find assistance with account access or a request you recognize.","Open support",login]]},
 {id:"membership",name:"Registration",title:"Get started with Horizon",body:"Choose an account, submit your details and follow your application through review.",image:8250947,alt:"An open notebook, pen and calculator on a desk",items:[
 ["choose","Choose an account","Select checking or savings in the first step of registration.","Start an application",enrollment],
 ["details","Personal details","Use your legal name and an email address you can access.","Enter details",enrollment],
 ["passphrase","Sign-in setup","Create your password and confirm it before submitting.","Set up access",enrollment],
 ["review","Application status","Sign in to see the current decision on your submitted application.","Check status",login],
 ["return","Returning clients","Go directly to the sign-in page with your registered email.","Client sign in",login]]}
];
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
export default function HorizonHome(){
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
 return <div className="fc"><a className="fc-skip" href="#main">Skip to content</a>
 <header className="fc-header" ref={header}><div className="fc-mast"><HorizonIdentity/><span className="fc-spacer"/><a className="fc-find" href="#finder">Find a service</a><ThemeSwitch/><Link className="fc-login" href={login}>Sign in ↗</Link>
 <details ref={drawer} className="fc-mobile"><summary aria-label="Main menu"><Menu className="menu-open" aria-hidden="true"/><X className="menu-close" aria-hidden="true"/></summary>
 <nav aria-label="Mobile navigation" onClick={e=>{if((e.target as Element).closest("a"))closeMobile()}}>
 {chapters.map(c=><details key={c.id}><summary>{c.name}</summary><a href={"#"+c.id}>Explore {c.name.toLowerCase()}</a>{c.items.map(i=><a key={i[0]} href={"#"+i[0]}>{i[1]}</a>)}</details>)}
 <a href="#news">Financial news</a><a href="#finder">Find a service</a><Link href={enrollment}>Register for access</Link>
 </nav></details></div>
 <nav aria-label="Explore Horizon">{chapters.map(c=><button key={c.id} id={"toggle-"+c.id} aria-expanded={open===c.id} aria-controls={open===c.id?"fc-menu":undefined} onClick={()=>setOpen(open===c.id?null:c.id)}>{c.name}<span aria-hidden="true">{open===c.id?"−":"+"}</span></button>)}<a href="#news" onClick={()=>setOpen(null)}>Financial news</a></nav>
 {active&&<div id="fc-menu" className="fc-menu"><div><small>{active.name}</small><h2>{active.title}</h2><a href={"#"+active.id} onClick={()=>setOpen(null)}>Explore all ↘</a></div><div>{active.items.map(i=><a key={i[0]} href={"#"+i[0]} onClick={()=>setOpen(null)}>{i[1]} <ArrowRight size={15}/></a>)}</div></div>}</header>
 <main id="main"><section className="fc-hero" id="home"><div><small>Horizon Finance US</small><h1>Your accounts.<br/><em>Your next move.</em></h1><p>Review your balances, follow a transfer, or put a number to your next savings goal.</p><Jump href={login}>Access your account</Jump><a className="fc-secondary" href="#planning">Explore the tools ↓</a></div><figure><img src={photo(5108585,1440)} alt="Wall Street and Water Street signs in Lower Manhattan" fetchPriority="high"/><figcaption>Lower Manhattan, New York</figcaption></figure></section>
 <section id="finder" className="fc-finder"><label htmlFor="service-search">What brings you here?</label><input id="service-search" type="search" placeholder="Search transfers, savings, password recovery…" value={query} onChange={e=>setQuery(e.target.value)}/>{query.trim()&&<div aria-live="polite">{matches.length?matches.map(i=><a key={i[0]} href={"#"+i[0]}>{i[1]} ↘</a>):"No matching services. Try a different term."}</div>}</section>
 {chapters.map(c=><div className={"fc-chapter chapter-"+c.id} key={c.id}><section id={c.id} className="fc-feature"><figure><img loading="lazy" src={photo(c.image,960)} alt={c.alt}/></figure><div><small>{c.name}</small><h2>{c.title}</h2><p>{c.body}</p><a href={"#"+c.items[0][0]}>{c.id==="planning"?"Open the calculators":"Explore "+c.name.toLowerCase()} ↓</a></div></section>
 <div className="fc-items">{c.items.map(([id,title,body,label,url])=><section key={id} id={id} className="fc-item"><h3>{title}</h3><p>{body}</p>{c.id==="planning"?<Calculator id={id}/>:<Jump href={url}>{label}</Jump>}</section>)}</div></div>)}
 <section id="news" className="fc-news"><small>Company reports</small><h2>Financial news</h2><div className="fc-filters" aria-label="Filter headlines">{["All",...stories.map(s=>s.publisher)].map(p=><button aria-pressed={publisher===p} onClick={()=>setPublisher(p)} key={p}>{p}</button>)}</div><div className="fc-stories">{stories.filter(s=>publisher==="All"||s.publisher===publisher).map(s=><article key={s.url}><img src={photo(s.image,760)} alt={s.alt} loading="lazy"/><small>{s.publisher} · <time dateTime={s.date}>{s.displayDate}</time></small><h3><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></h3><p>{s.summary}</p><Jump href={s.url}>Read release</Jump></article>)}</div></section>
 <section id="access" className="fc-access"><h2>Ready to sign in?</h2><Jump href={login}>Client sign in</Jump><Jump href={enrollment}>New registration</Jump></section></main><footer><HorizonIdentity/><span>© 2026 Horizon Finance US</span><a href="#home">Back to top ↑</a></footer></div>
}
