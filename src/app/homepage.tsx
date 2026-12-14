"use client";
import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  Plus,
} from "lucide-react";
import Brand from "@/components/EditorialWordmark";
import { login, enrollment } from "./horizon-content";
import "./homepage.css";

const sections = [
  [
    "Personal",
    ["Checking", "#checking"],
    ["Savings", "#savings"],
    ["Transfers", "#transfers"],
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
        <section className="cover">
          <div>
            <small>Horizon Finance US · Product preview</small>
            <h1>
              From payday
              <br />
              to someday.
            </h1>
            <p>
              Keep today’s spending in checking. Put tomorrow’s plans in
              savings. See how the two fit together.
            </p>
            <a className="pill" href="#checking">
              Explore accounts <ArrowRight size={18} />
            </a>
          </div>
        </section>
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
        <Planner />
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
