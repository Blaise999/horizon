"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  Plus,
  Lock,
  Unlock,
  Wallet,
  CreditCard,
  Send,
  Target,
  Newspaper,
} from "lucide-react";
import Brand from "@/components/EditorialWordmark";
import { login, enrollment } from "./horizon-content";
import "./homepage.css";
import { FinanceNews, CustomerStories } from "./LandingEditorial";
import { MoneyGlance } from "./MoneyGlance";
import { AccountClip, Paycheck, LandingMotion } from "./LandingMotion";

const sections = [
  [
    "Accounts",
    ["Checking", "#checking", "Money for everyday spending"],
    ["Savings", "#savings", "Set goals and track progress"],
    ["At a glance", "#glance", "Spending, cards and activity"],
  ],
  [
    "Cards",
    ["Virtual cards", "#cards", "Explore designs and controls"],
  ],
  [
    "Move money",
    ["Send abroad", "#international", "What to check before you send"],
    ["Track a request", "#transfers", "Follow each review stage"],
    ["Crypto", "#crypto", "Guides to digital assets"],
  ],
  [
    "Plan ahead",
    ["Paycheck planner", "#paycheck", "Split each payday three ways"],
    ["Mortgage calculator", "#mortgage", "Estimate a monthly payment"],
    ["Ways to use Horizon", "#stories", "Example money goals"],
  ],
  [
    "Insights",
    ["Market news", "#news", "U.S. finance headlines"],
    ["Questions", "#questions", "Straight answers"],
    ["About Horizon", "#company", "Who and where we are"],
  ],
] as const;
const icons = [Wallet, CreditCard, Send, Target, Newspaper];
const faq = [
  [
    "Why is my grocery bill up if prices fell?",
    "The Consumer Price Index tracks a broad mix of purchases, including rent, gas and food. A drop in gas prices can pull the average down even when the groceries you buy cost more.",
  ],
  [
    "How can prices fall for the month but rise for the year?",
    "Picture a basket that cost $100 last November, $105 in October and $104 this November. That’s $1 less than last month and $4 more than a year ago.",
  ],
  [
    "What does a shorter mortgage term change?",
    "For the same amount and fixed interest rate, a 15-year loan has higher monthly payments than a 30-year loan. You pay down the balance faster, so you pay less interest overall when the rate is positive.",
  ],
  [
    "Why might a lender’s monthly estimate be higher?",
    "The calculator covers the loan balance and interest. A lender’s estimate may also include property taxes, homeowners insurance and mortgage insurance. Check which costs each estimate includes.",
  ],
  [
    "Can I use the virtual cards at checkout?",
    "This demonstration illustrates virtual card controls. It does not issue payment cards.",
  ],
  [
    "How do I compare international transfers?",
    "Compare the total cost in your currency and the final amount the recipient gets. Check the delivery estimate, too.",
  ],
  [
    "What’s the difference between checking and savings?",
    "Checking is for regular spending, like rent and groceries. Savings gives money for a future expense a place of its own.",
  ],
  [
    "What should I have ready?",
    "Have a valid government ID, proof of address, and your Social Security number or ITIN ready when you apply.",
  ],
  [
    "Does the planner include interest?",
    "It divides the amount you still need by your monthly contribution and rounds up to a full month. It assumes no interest or withdrawals.",
  ],
  [
    "Can I open an account here?",
    "Explore the application workflow. Account opening is available only through an approved enrollment provider.",
  ],
];
function Header() {
  const [open, setOpen] = useState(""),
    [mobile, setMobile] = useState(false);
  const bar = useRef<HTMLElement>(null);
  function close() {
    setOpen("");
    setMobile(false);
  }
  useEffect(() => {
    function outside(e: Event) {
      if (!bar.current?.contains(e.target as Node)) close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  useEffect(() => {
    if (!mobile) return;
    document.documentElement.style.overflow = "hidden";
    const wide = matchMedia("(min-width:1181px)");
    wide.addEventListener("change", close);
    return () => {
      document.documentElement.style.overflow = "";
      wide.removeEventListener("change", close);
    };
  }, [mobile]);
  return (
    <header
      ref={bar}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          document.getElementById(mobile ? "toggle" : "menu-" + open)?.focus();
          close();
        }
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) close();
      }}
    >
      <Brand />
      <nav id="primary" className={mobile ? "show" : ""} aria-label="Main">
        {sections.map(([label, ...items], n) => {
          const Icon = icons[n];
          return (
            <div key={label} className="group">
              <button
                id={"menu-" + label}
                aria-expanded={open === label}
                onClick={() => setOpen(open === label ? "" : label)}
              >
                <Icon className="groupIcon" size={20} aria-hidden="true" />
                {label}
                <ChevronDown className="chev" size={14} />
              </button>
              {open === label && (
                <div className="drop">
                  {items.map(([title, url, note]) => (
                    <a key={url} href={url}>
                      <b>{title}</b>
                      <span>{note}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div className="menuActions">
          <a className="pill" href={enrollment}>
            Create account
          </a>
          <a className="ghost" href={login}>
            Log in
          </a>
        </div>
      </nav>
      <Link className="login ghost" href={login} prefetch={true}>Log in</Link>
      <a className="pill join" href={enrollment}>
        Create account
      </a>
      <button
        id="toggle"
        aria-label="Menu"
        aria-controls="primary"
        aria-expanded={mobile}
        onClick={() => {
          setMobile(!mobile);
          setOpen("");
        }}
      >
        {mobile ? <X /> : <Menu />}
      </button>
    </header>
  );
}
function InstrumentChart({values,label}:{values:number[];label:string}){
 const [point,setPoint]=useState<number|null>(null);
 const max=Math.max(1,...values), coords=values.map((v,i)=>[12+i*296/Math.max(1,values.length-1),110-v/max*94]);
 const line=coords.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ");
 const selected=point===null?null:coords[Math.min(point,coords.length-1)];
 return <figure className="hzInstrument"><svg viewBox="0 0 320 124" role="img" aria-label={label} onPointerMove={e=>{const b=e.currentTarget.getBoundingClientRect();setPoint(Math.max(0,Math.min(values.length-1,Math.round(((e.clientX-b.left)/b.width*320-12)/296*(values.length-1)))));}} onPointerLeave={()=>setPoint(null)}>
 {[16,47,78,110].map(y=><path key={y} d={"M12 "+y+"H308"} stroke="currentColor" opacity=".15"/>)}<path d={line+" L308 110 L12 110 Z"} fill="currentColor" opacity=".12"/><path d={line} fill="none" stroke="currentColor" strokeWidth="2"/>{selected&&<g><path d={"M"+selected[0]+" 10V110"} stroke="currentColor" strokeDasharray="3 3"/><circle cx={selected[0]} cy={selected[1]} r="4" fill="currentColor"/></g>}</svg><figcaption>{point===null?label:"Period "+point+" · "+values[Math.min(point,values.length-1)].toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})}</figcaption></figure>
}
function Mortgage() {
  const [loan, setLoan] = useState(320000);
  const [rate, setRate] = useState(6);
  const [years, setYears] = useState(30);
  const r = rate / 1200;
  const monthly = r ? loan * r / (1 - (1 + r) ** (-12 * years)) : loan / (12 * years);
  const dollars = (n: number) => n.toLocaleString("en-US", {style:"currency", currency:"USD", maximumFractionDigits:0});
  return (
    <section id="mortgage" className="scene">
      <div>
        <small>Fixed-rate mortgage</small>
        <h2>Plan for a place of your own.</h2>
        <p>Start with the home price minus your down payment. Compare loan terms to see how much you’d pay each month.</p>
        <a href="https://www.freddiemac.com/pmms">Check Freddie Mac’s weekly rates <ArrowUpRight size={18}/></a>
      </div>
      <div className="loanBox">
        <label>Loan amount · {dollars(loan)}
          <input type="range" min="25000" max="1500000" step="5000" value={loan} onChange={e => setLoan(+e.target.value)}/>
        </label>
        <label>Annual interest · {rate}%
          <input type="range" min="0" max="15" step=".125" value={rate} onChange={e => setRate(+e.target.value)}/>
        </label>
        <label>Term · {years} years
          <input type="range" min="10" max="30" step="5" value={years} onChange={e => setYears(+e.target.value)}/>
        </label>
        <InstrumentChart label="Estimated remaining principal by year" values={Array.from({length:years+1},(_,i)=>Math.max(0,r?loan*(1+r)**(12*i)-monthly*((1+r)**(12*i)-1)/r:loan-monthly*12*i))}/><output aria-live="polite">{dollars(monthly)} / mo</output>
        Estimated principal and interest only. Excludes taxes, insurance and fees.
      </div>
    </section>
  );
}

function Cards() {
  const [frozen, setFrozen] = useState(false);
  const [design,setDesign] = useState(0);
  const designs = ["Graphite","Sapphire","Ivory"];
  return (
    <section id="cards" className="scene cards">
      <div className={"orbit"+(frozen?" iced":" running")} aria-hidden="true"
        onPointerMove={event => {
          if (frozen || event.pointerType === "touch") return;
          const el = event.currentTarget;
          const bounds = el.getBoundingClientRect();
          const x = (event.clientX - bounds.left) / bounds.width;
          const y = (event.clientY - bounds.top) / bounds.height;
          el.style.setProperty("--tiltX", (0.5 - y) * 32 + "deg");
          el.style.setProperty("--tiltY", (x - 0.5) * 42 + "deg");
          el.style.setProperty("--shine", x * 100 + "% " + y * 100 + "%");
        }}
        onPointerLeave={event => {
          for (const prop of ["--tiltX", "--tiltY", "--shine"]) event.currentTarget.style.removeProperty(prop);
        }}>
        <div className="fan">
          <div className={"hzConceptCard design"+design}><div className="hzCardTop"><b>HORIZON</b><span>VIRTUAL</span></div><div className="hzCardLines"/><div className="hzCardBottom"><span>HORIZON / 01</span><strong>•••• 2048</strong></div></div>
        </div>
      </div>
      <div>
        <small>Virtual cards</small>
        <h2>Card controls, at a glance.</h2>
        <p>
          Explore how virtual card controls can help manage spending permissions. This interactive concept is not an issued payment card.
        </p>
        <button className="pill" onClick={() => {setFrozen(v=>!v);if(matchMedia("(pointer:coarse)").matches&&!matchMedia("(prefers-reduced-motion: reduce)").matches)navigator.vibrate?.(8);}}>
          {frozen ? <Unlock size={17} /> : <Lock size={17} />}
          {frozen ? "Unfreeze card" : "Freeze card"}
        </button>
        <div className="hzDesignPicker" aria-label="Card artwork">{designs.map((name,i)=><button key={name} aria-pressed={design===i} onClick={()=>setDesign(i)}>{name}</button>)}<button onClick={()=>setDesign((design+1+Math.floor(Math.random()*2))%3)}>Shuffle</button></div>
        <span className="status" aria-live="polite">
          {frozen ? "Demo · Frozen" : "Demo · Active"}
        </span>
      </div>
    </section>
  );
}
const routes = [
  [
    "International",
    "Cross-border payment considerations.",
    "For a payment to London, check the recipient’s name, bank details and currency. Compare the amount they’ll receive after the exchange rate and fees.",
  ],
  [
    "Wire",
    "When timing matters.",
    "Confirm the wire instructions with the recipient. Check the bank’s cutoff time and fees before scheduling a time-sensitive payment.",
  ],
  [
    "ACH",
    "Domestic payment infrastructure.",
    "For a recurring US payment, check the routing number, account type and payment date. Allow for weekends and bank holidays.",
  ],
] as const;
function Transfers() {
  const [route, setRoute] = useState(0);
  return (
    <section id="international" className="world">
      <div>
        <small>International & domestic transfers</small>
        <div className="switch">
          {routes.map(([label], i) => (
            <button
              key={label}
              aria-pressed={route === i}
              onClick={() => setRoute(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h2>{routes[route][1]}</h2>
          <p>{routes[route][2]}</p>
        </div>
        <svg className="hzRouteMap" viewBox="0 0 600 200" role="img" aria-label="Illustrative payment routes between New York, London and Frankfurt"><path d="M65 130 Q240 -40 350 60 T535 110" fill="none" stroke="currentColor" strokeDasharray="5 8" className={route===2?"":"hzRouteActive"}/><path d="M65 130 Q170 190 260 130" fill="none" stroke="currentColor" strokeDasharray="5 8" className={route===2?"hzRouteActive":""}/>{[[65,130,"NEW YORK"],[350,60,"LONDON"],[535,110,"FRANKFURT"],[260,130,"US NETWORK"]].map(([x,y,name])=><g key={name}><circle cx={x} cy={y} r="5" fill="currentColor"/><text x={x} y={Number(y)+22} textAnchor="middle" fill="currentColor" fontSize="11">{name}</text></g>)}</svg><a href="#transfers">
          Follow a request <ArrowRight size={19} />
        </a>
      </div>
    </section>
  );
}
function Crypto() {
  return (
    <section className="scene crypto" id="crypto">
      <div>
        <small>Crypto · Digital assets</small>
        <h2>Before you send.</h2>
        <p>
          A crypto transfer has three parts worth checking twice. Open each one
          to see why.
        </p>
        {[
          [
            "01   The asset",
            "Check the full asset name and ticker. Similar names can refer to different tokens.",
          ],
          [
            "02   The network",
            "The receiving wallet must support the selected network. A transfer on the wrong network may be unrecoverable.",
          ],
          [
            "03   The destination",
            "Verify the full wallet address and any required memo with the recipient. A confirmed transfer generally can’t be reversed.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>{a}</p>
          </details>
        ))}
        <p className="risk">
          Crypto prices can change rapidly. This guide doesn’t offer trading or
          custody.
        </p>
      </div>
      <div
        className="shot coin"
        role="img"
        aria-label="Bitcoin token in front of a market display"
      />
    </section>
  );
}

function Planner() {
  const [goal, setGoal] = useState(3000),
    [monthly, setMonthly] = useState(500);
  return (
    <section id="savings" className="scene road">
      <div>
        <small>Savings</small>
        <h2>Plan with a longer horizon.</h2>
        <p>
          Model a savings target against monthly contributions and evaluate the time required to reach it.
        </p>
      </div>
      <div className="calc">
        {(
          [
            ["Still to save", goal, setGoal, 20000],
            ["Per month", monthly, setMonthly, 2000],
          ] as const
        ).map(([title, value, set, max]) => (
          <label key={title}>
            {title}
            <b>${value.toLocaleString("en-US")}</b>
            <input
              type="range"
              min={50}
              step={50}
              max={max}
              value={value}
              onChange={(e) => set(Number(e.target.value))}
            />
          </label>
        ))}
        <output aria-live="polite">
          {Math.ceil(goal / monthly)} {goal <= monthly ? "month" : "months"}
        </output>
        <InstrumentChart label="Projected savings over time" values={Array.from({length:Math.min(60,Math.ceil(goal/monthly))+1},(_,i)=>Math.min(goal,i*monthly))}/><span>Assumes no interest or withdrawals. Chart shows up to 60 months.</span>
      </div>
    </section>
  );
}
export default function Homepage() {
  const [saving, setSaving] = useState(false);
  useEffect(()=>{
    const root=document.querySelector<HTMLElement>(".hz");if(!root)return;
    const zones=[[".hzMaster","#07080a","#fafafa","#10b981"],["#cards","#0b1221","#f0f4f8","#38bdf8"],["#news","#f4f3ef","#0d0e11","#e11d48"],["#savings","#faf9f5","#111816","#059669"]];
    const mix=(a:string,b:string,t:number)=>"rgb("+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t)).join(",")+")";
    let frame=0;let lastPalette="";
    const update=()=>{frame=0;const y=innerHeight*.35;let prev=zones[0],next=zones[0],t=0;
      for(const z of zones.slice(1)){const el=document.querySelector(z[0]);if(!el)continue;const top=el.getBoundingClientRect().top;if(top<=y){prev=z;next=z;continue;}next=z;t=Math.max(0,Math.min(1,1-(top-y)/(innerHeight*.65)));break;}
      const palette=[1,2,3].map(i=>mix(prev[i],next[i],t));const key=palette.join("|");if(key!==lastPalette){lastPalette=key;["bg","ink","accent"].forEach((k,i)=>root.style.setProperty("--hz-scroll-"+k,palette[i]));}
    };const scroll=()=>{if(!frame)frame=requestAnimationFrame(update)};update();window.addEventListener("scroll",scroll,{passive:true});window.addEventListener("resize",scroll);return()=>{window.removeEventListener("scroll",scroll);window.removeEventListener("resize",scroll);cancelAnimationFrame(frame)};
  },[]);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (target.id === "cards") target.classList.toggle("inView", isIntersecting);
        else if (isIntersecting) {
          target.classList.add("mediaReady");
          observer.unobserve(target);
        }
      }
    }, {rootMargin: "220px"});
    document.querySelectorAll(".hz :is(.world,.coin,.guide,.road,#stories,#cards)")
      .forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  return (
    <div className="hz">
      <Header />
      <main>
        <LandingMotion />
        <section className="hzBrief"><small>THE HORIZON BRIEF</small><h2>Accounts. Payments. Perspective.</h2><div>{[["01 / Accounts","Explore account records and activity.","#checking"],["02 / Payments","Understand transfer review and payment rails.","#international"],["03 / Insights","Follow financial news and planning tools.","#news"]].map(([label,body,url])=><a key={url} href={url}><b>{label}</b><span>{body}</span><ArrowUpRight size={20}/></a>)}</div></section>
        <section className="hzAtlas" aria-label="Payment infrastructure">
          <div className="hzAtlasLead"><small>02 / PAYMENT INFRASTRUCTURE</small><h2>Money has<br/><em>many routes.</em></h2><p>Explore how domestic and international payment instructions move through different networks.</p><a href="#international">Explore payment routes <ArrowUpRight size={20}/></a></div>
          <div className="hzAtlasBoard"><small>NETWORK OVERVIEW / ILLUSTRATIVE</small><svg viewBox="0 0 600 300" role="img" aria-label="Illustrative payment network connecting domestic and international routes"><g fill="none" stroke="currentColor" strokeWidth="1"><path d="M60 150H540M300 30V270M60 150Q300 -60 540 150M60 150Q300 360 540 150M150 75L450 225M150 225L450 75" strokeDasharray="5 7"/><ellipse cx="300" cy="150" rx="180" ry="110"/><ellipse cx="300" cy="150" rx="90" ry="110"/></g>{[[60,150],[150,75],[150,225],[300,150],[450,75],[450,225],[540,150]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="13" fill="none" stroke="currentColor"/><circle cx={x} cy={y} r="4" fill="currentColor"/></g>)}</svg><div className="hzAtlasLegend"><span>ACH / DOMESTIC</span><span>WIRE / BANK NETWORKS</span><span>FX / CROSS-BORDER</span></div></div>
        </section>
        <Cards />
        <section id="checking" className="scene compare">
          <AccountClip saving={saving}/>
          <div>
            <small>Personal accounts</small>
            <div className="switch">
              {["Checking", "Savings"].map((title, i) => (
                <button
                  key={title}
                  aria-pressed={saving === !!i}
                  onClick={() => setSaving(!!i)}
                >
                  {title}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              <h2>
                {saving
                  ? "Build a reserve."
                  : "Understand available funds."}
              </h2>
              <p>
                {saving
                  ? "Add up the deposit, moving van and first grocery run. Then see how much to set aside each month before you get the keys."
                  : "Start with your balance, then subtract rent, subscriptions and any purchases still pending. What’s left is your budget for the week."}
              </p>
            </div>
            <a href={saving ? "#savings" : "#guide"}>
              {saving ? "Plan a goal" : "See what you’ll need"}
              <ArrowRight />
            </a>
          </div>
        </section>
        <MoneyGlance />
        <Paycheck />
        <Transfers />
        <section id="transfers" className="scene flow">
          <div>
            <small>Transfers</small>
            <h2>From instruction to decision.</h2>
            <p>
              A request can be under review even after you’ve sent it. Here’s
              what each stage means.
            </p>
          </div>
          <ol>
            {[
              ["Submitted", "Your request has a reference number."],
              ["In review", "The recipient and amount are being checked."],
              [
                "Decision",
                "Approved or declined. Approval alone doesn’t confirm delivery.",
              ],
            ].map(([title, body]) => (
              <li key={title}>
                <b>{title}</b>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>
        <Crypto />
        <FinanceNews />
        <section className="hzManifesto"><small>THE LONG VIEW / 03</small><h2>Clarity today.<br/><em>Perspective tomorrow.</em></h2><a href="#savings">Explore planning tools <ArrowRight size={20}/></a></section>
        <Planner />
        <Mortgage />
        <CustomerStories />
        <section className="hzClosing"><small>HORIZON / ACCOUNT ACCESS</small><h2>Your next move<br/><em>starts here.</em></h2><div className="heroActions"><a className="pill" href={enrollment}>Explore account access <ArrowRight size={18}/></a><a className="ghost" href={login}>Log in</a></div></section>
        <section id="guide" className="guide">
          <small>Getting started</small>
          <h2>How applications work.</h2>
          <p>
            Submit your details online. We’ll review your application and let you know next steps by email.
          </p>
          <a className="pill" href={enrollment}>
            Check availability <ArrowRight size={18} />
          </a>
        </section>
        <section className="scene questions" id="questions">
          <h2>Finance Q&A</h2>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer id="company">
        <div>
          <Brand />
          <p>
            Horizon Finance US is a demonstration workspace for account records, payment requests and financial education. No real deposits, card issuance or payment settlement.
          </p>
          <address id="address">
            300 Atlantic Street, Suite 600
            <br />
            Stamford, CT 06901
          </address>
        </div>
        {sections.map(([name, ...items]) => (
          <div key={name}>
            <b>{name}</b>
            {items.map(([label, url]) => (
              <a key={label} href={url}>
                {label}
              </a>
            ))}
          </div>
        ))}
        <p>
          © 2026 Horizon Finance US
        </p>
      </footer>
    </div>
  );
}