"use client";
import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  Plus,
  Pause,
  Play,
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
    ["Savings planner", "#savings"],
    ["Account comparison", "#checking"],
    ["Application guide", "#guide"],
  ],
  [
    "Company",
    ["About Horizon", "#company"],
    ["Stamford address", "#address"],
    ["Questions", "#questions"],
  ],
] as const;
const faq = [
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
    "The walkthrough includes a fictional profile and a document checklist. Leave your ID, tax number and bank details out of the preview.",
  ],
  [
    "Does the planner include interest?",
    "It divides the amount you still need by your monthly contribution and rounds up to a full month. It assumes no interest or withdrawals.",
  ],
  [
    "Can I open an account here?",
    "Horizon is a product preview. You can explore the application process, but it won’t open a bank account, accept deposits or send funds.",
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
function OfficeHero() {
  const movie = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = movie.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (reduced.matches) el.pause();
      else void el.play().catch(() => setPlaying(false));
    };
    sync();
    reduced.addEventListener("change", sync);
    return () => reduced.removeEventListener("change", sync);
  }, []);
  return (
    <section className="cover">
      <video
        ref={movie}
        muted
        loop
        playsInline
        preload="none"
        poster="/horizon-home/office.jpg"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src="/horizon-home/office.mp4" type="video/mp4" />
        <source
          src="/horizon-home/office.webm"
          type="video/webm"
          onError={() => setFailed(true)}
        />
      </video>
      <div>
        <small>Horizon Finance US · Product preview</small>
        <h1>
          Money in
          <br />
          motion.
        </h1>
        <p>
          From a morning coffee to a transfer across the Atlantic. Explore
          everyday accounts, virtual cards and international payments.
        </p>
        <a className="pill" href="#cards">
          Explore Horizon <ArrowRight size={18} />
        </a>
      </div>
      {!failed && (
        <button
          className="motion"
          aria-label={playing ? "Pause video" : "Play video"}
          onClick={() => {
            const el = movie.current!;
            if (el.paused) void el.play().catch(() => setFailed(true));
            else el.pause();
          }}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
      )}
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
        <small>Virtual cards · Design preview</small>
        <h2>One card for the little things.</h2>
        <p>
          Picture a separate card for streaming, deliveries and online shopping.
          Try the freeze control to see how a card pause would look.
        </p>
        <button className="pill" onClick={() => setFrozen(!frozen)}>
          {frozen ? <Unlock size={17} /> : <Lock size={17} />}
          {frozen ? "Unfreeze preview" : "Freeze preview"}
        </button>
        <span className="status" aria-live="polite">
          {frozen ? "Frozen · New purchases paused" : "Active · Preview only"}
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
        <OfficeHero />
        <Cards />{" "}
        <section id="checking" className="scene compare">
          <div
            className={saving ? "shot sea" : "shot gig"}
            role="img"
            aria-label={
              saving ? "Waves at sea" : "A concert crowd under falling confetti"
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
                  ? "Keep the coast in sight."
                  : "Tickets go on sale at nine."}
              </h2>
              <p>
                {saving
                  ? "A weekend by the water starts with the first deposit. Work out how much to put away each month."
                  : "Before you say yes to the group chat, check what’s left after rent, bills and your last night out."}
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
        <section id="guide" className="guide">
          <small>Getting started</small>
          <h2>Before you apply.</h2>
          <p>
            Walk through account selection, identity checks, tax residency and
            document review using a fictional profile. No uploads needed.
          </p>
          <a className="pill" href={enrollment}>
            Preview sign-up <ArrowRight size={18} />
          </a>
        </section>
        <section className="scene questions" id="questions">
          <h2>Good to know.</h2>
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
          © 2026 Horizon Finance US · Product preview only. No accounts are
          opened and no funds are held or transferred.
        </p>
      </footer>
    </div>
  );
}
