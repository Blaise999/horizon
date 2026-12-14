"use client";
import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Pause, Play, Menu,
  X,
  Plus,
  Lock,
  Unlock,
} from "lucide-react";
import Brand from "@/components/EditorialWordmark";
import { login, enrollment } from "./horizon-content";
import "./homepage.css";

const sections = [
  [
    "Personal",
    ["Checking", "#checking"],
    ["Savings", "#savings"],
    ["Virtual cards", "#cards"],
    ["International transfers", "#international"],
    ["Request tracking", "#transfers"],
    ["Crypto", "#crypto"],
  ],
  [
    "Tools",
    ["Mortgage calculator", "#mortgage"],
    ["US finance news", "#news"],
    ["Savings planner", "#savings"],
    ["Account comparison", "#checking"],
    ["Application guide", "#guide"],
  ],
  [
    "Company",
    ["About Horizon", "#company"],
    ["Stamford address", "#address"],
    ["Customer stories", "#stories"],
    ["Finance Q&A", "#questions"],
  ],
] as const;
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
    "The cards show Horizon’s design and freeze control. They have no usable payment credentials.",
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
    "The walkthrough uses a name you invent and a document checklist. Leave your ID, tax number and bank details out of the form.",
  ],
  [
    "Does the planner include interest?",
    "It divides the amount you still need by your monthly contribution and rounds up to a full month. It assumes no interest or withdrawals.",
  ],
  [
    "Can I open an account here?",
    "You can explore the application process, but it won’t open a bank account, accept deposits or send funds.",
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
      <div className="notice"><strong>Product preview</strong><span>Portfolio project · No real accounts or transactions</span></div>
      <Brand />
      <nav id="primary" className={mobile ? "show" : ""}>
        {sections.map(([label, ...items]) => (
          <div key={label}>
            <button
              id={"menu-" + label}
              aria-expanded={open === label}
              onClick={() => setOpen(open === label ? "" : label)}
            >
              {label}
              <ChevronDown size={14} />
            </button>
            {open === label && (
              <div className="drop">
                {items.map(([title, url]) => (
                  <a key={url} href={url}>
                    {title}
                    <ArrowUpRight size={16} />
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
      <a className="login" href={login}>
        Log in
      </a>
      <a className="pill" href={enrollment}>
        Sign up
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
function MotionHero() {
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = film.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (motion.matches) video?.pause();
      else video?.play().catch(() => setPlaying(false));
    }
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);
  return (
    <section className={"motionHero" + (playing ? " running" : "")}>
      <video ref={film} muted loop playsInline preload="auto" aria-hidden="true"
        src="/horizon-home/horizon.mp4" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div>
        <h1>Money in<br/>motion.</h1>
        <p>Manage everyday spending, try a virtual card and plan your first home with Horizon.</p>
        <a className="pill" href="#checking">Compare accounts <ArrowRight size={18}/></a>
      </div>
      <div className="orbit" aria-hidden="true"
        onPointerMove={event => {
          if (!playing || event.pointerType === "touch") return;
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
          <div className="backCard graphite" />
          <div className="backCard sapphire" />
        <div className="metal"><b>Horizon</b><i/><span>••••　2048</span><em>VIRTUAL</em></div>
        </div>
      </div>
      <button className="playback" aria-label={playing ? "Pause motion" : "Play motion"}
        onClick={() => playing ? film.current?.pause() : film.current?.play().catch(() => setPlaying(false))}>
        {playing ? <Pause size={18}/> : <Play size={18}/>}
      </button>
    </section>
  );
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
        <output aria-live="polite">{dollars(monthly)} / mo</output>
        Estimated principal and interest only. Excludes taxes, insurance and fees.
      </div>
    </section>
  );
}

function FinanceNews() {
  return (
    <section id="news" className="scene">
      <div><small>December 2026</small><h2>U.S. finance news</h2></div>
      <div>
        <a href="https://www.bls.gov/news.release/archives/cpi_12102026.htm">
          <i className="storyPhoto grocery" aria-hidden="true" />
          <span>Dec 10 · Bureau of Labor Statistics</span>
          U.S. consumer prices fell 0.1% in November, up 3.7% from a year earlier
        </a>
        <a href="https://www.bls.gov/news.release/archives/empsit_12042026.htm">
          <i className="storyPhoto factory" aria-hidden="true" />
          <span>Dec 4 · Bureau of Labor Statistics</span>
          Payrolls barely changed in November as unemployment stood at 4.0%
        </a>
      </div>
    </section>
  );
}
const stories = [
  ["Maya", "First-time homebuyer", "Maya wants to know how buying a home would change her monthly budget. She compares payments on 15-year and 30-year mortgages, then adds taxes and insurance before comparing the total with her rent."],
  ["Andre", "Freelance photographer", "Andre pays for photo editing software once a year and cloud storage every month. He keeps both subscriptions on one virtual card so he can spot renewals between shoots."],
  ["Jo", "Graduate student", "Jo needs $600 for a move before the next semester. At $75 a month, it’ll take eight months. With six months left on the lease, Jo tries $100 a month in the savings planner."],
];

function CustomerStories() {
  const [index, setIndex] = useState(0);
  const [name, role, story] = stories[index];
  return (
    <section id="stories" className="scene">
      <div>
        <h2>Customer stories</h2>
        <div className="voices">
          {stories.map(([person], i) => (
            <button key={person} aria-pressed={index === i} onClick={() => setIndex(i)}>{person}</button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <figure key={name}>
          <div className="storyText">{story}</div>
          <figcaption>{name} · {role}</figcaption>
        </figure>
      </div>
    </section>
  );
}

function Cards() {
  const [frozen, setFrozen] = useState(false);
  return (
    <section id="cards" className="scene cards">
      <div
        className={"cardArt" + (frozen ? " frozen" : "")}
        role="img"
        aria-label="Ice blue and graphite Horizon virtual card designs"
      />
      <div>
        <small>Virtual cards</small>
        <h2>A card just for subscriptions.</h2>
        <p>
          Keep streaming, music and app renewals together. Try freezing the sample card below, then switch it back on.
        </p>
        <button className="pill" onClick={() => setFrozen(!frozen)}>
          {frozen ? <Unlock size={17} /> : <Lock size={17} />}
          {frozen ? "Unfreeze card" : "Freeze card"}
        </button>
        <span className="status" aria-live="polite">
          {frozen ? "Frozen · New purchases paused" : "Active"}
        </span>
      </div>
    </section>
  );
}
const routes = [
  [
    "International",
    "Across the Atlantic.",
    "For a payment to London, check the recipient’s name, bank details and currency. Compare the amount they’ll receive after the exchange rate and fees.",
  ],
  [
    "Wire",
    "When timing matters.",
    "Confirm the wire instructions with the recipient. Check the bank’s cutoff time and fees before scheduling a time-sensitive payment.",
  ],
  [
    "ACH",
    "Closer to home.",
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
        <a href="#transfers">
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
        <h2>Make it a date.</h2>
        <p>
          That road trip has a price. Give it a timeline. Try a few monthly
          amounts and see when you could have enough.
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
        <span>Assumes no interest or withdrawals.</span>
      </div>
    </section>
  );
}
export default function Homepage() {
  const [saving, setSaving] = useState(false);
  return (
    <div className="hz">
      <Header />
      <main>
        <MotionHero />
        <Cards />{" "}
        <section id="checking" className="scene compare">
          <div
            className={saving ? "shot sea" : "shot gig"}
            role="img"
            aria-label={
              saving ? "A couple unpacking in their new home" : "A woman using her phone at a café"
            }
          />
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
                  ? "Your first month in a new home."
                  : "What’s left until payday?"}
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
        <Transfers />
        <section id="transfers" className="scene flow">
          <div>
            <small>Transfers</small>
            <h2>Did it go through?</h2>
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
        <Planner />
        <Mortgage />
        <FinanceNews />
        <CustomerStories />
        <section id="guide" className="guide">
          <small>Getting started</small>
          <h2>Try the signup process.</h2>
          <p>
            Choose checking or savings, enter a made-up name and country, then review the sample document checklist.
          </p>
          <a className="pill" href={enrollment}>
            Try sign-up <ArrowRight size={18} />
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
            Horizon Finance US explores everyday money decisions, from the next
            bill to the next big trip.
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
