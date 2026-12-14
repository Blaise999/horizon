"use client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Menu,
  X,
  Coffee,
  TrainFront,
  Plane,
  BriefcaseBusiness,
} from "lucide-react";
import Brand from "@/components/EditorialWordmark";
import ThemeSwitch from "@/components/ThemeSwitch";
import { login, pathFor, chapters } from "./horizon-content";
import "./homepage.css";

const accounts = [
  {
    name: "Checking",
    balance: "4,285.60",
    rows: [
      [Coffee, "Field Coffee", "−$5.40"],
      [TrainFront, "Metro pass", "−$34.00"],
      [BriefcaseBusiness, "Paycheck", "+$2,100.00"],
    ],
  },
  {
    name: "Savings",
    balance: "8,740.00",
    rows: [
      [ArrowDownLeft, "From checking", "+$500.00"],
      [Plane, "Flight deposit", "−$280.00"],
      [ArrowDownLeft, "From checking", "+$500.00"],
    ],
  },
] as const;
const links = [
  ["Accounts", "#accounts"],
  ["Transfers", "#transfers"],
  ["Planning", "#planning"],
  ["Security", pathFor("security")],
];
function Preview() {
  const [index, setIndex] = useState(0);
  const account = accounts[index];
  const chart = index
    ? "M0 80 L42 75 49 60 126 56 150 65 171 50 218 47 235 23 290 21 313 9"
    : "M0 73 L23 61 44 70 70 48 87 53 112 33 131 41 147 38 165 57 188 48 211 53 239 23 261 31 275 19 297 25 313 9";
  return (
    <section className="sample" aria-label="Sample account">
      <div className="selector">
        {accounts.map(({ name }, i) => (
          <button
            key={name}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <span>Available balance</span>
        <strong>${account.balance}</strong>
        <svg viewBox="0 0 320 94" aria-hidden="true">
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="#357aff" stopOpacity=".32" />
              <stop offset="1" stopColor="#357aff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={chart + " V98 H0Z"} fill="url(#fill)" />
          <path
            d={chart}
            stroke="#245de9"
            strokeWidth="3"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="313" cy="9" r="6" fill="#245de9" />
        </svg>
        <b>Recent activity</b>
        {account.rows.map(([Icon, name, value], i) => (
          <div className="entry" key={i}>
            <Icon size={18} />
            {name}
            <span>{value}</span>
          </div>
        ))}
      </div>
      <small>Interactive demo · Sample data</small>
    </section>
  );
}
function Planner() {
  const [amount, setAmount] = useState(500);
  return (
    <section id="planning" className="band">
      <div>
        <b>Savings planner</b>
        <h2>When could you take that trip?</h2>
        <p>
          Say you need another $3,000. Adjust your monthly savings to see how
          soon you could get there.
        </p>
        <a href={pathFor("planning")}>
          Explore all calculators <ArrowRight />
        </a>
      </div>
      <div className="planner">
        <label htmlFor="amount">Monthly savings</label>
        <strong>${amount.toLocaleString("en-US")}</strong>
        <input
          id="amount"
          type="range"
          min="100"
          max="1500"
          step="50"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
        />
        <output aria-live="polite">
          {Math.ceil(3000 / amount)} months to reach $3,000
        </output>
        <small>Assumes regular deposits and no interest.</small>
      </div>
    </section>
  );
}
export default function Homepage() {
  const [menu, setMenu] = useState(false);
  return (
    <div className="hz">
      <header
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setMenu(false);
            document.getElementById("hz-toggle")?.focus();
          }
        }}
      >
        <Brand />
        <nav id="hz-nav" className={menu ? "expanded" : ""}>
          {links.map(([name, url]) => (
            <a key={name} href={url} onClick={() => setMenu(false)}>
              {name}
            </a>
          ))}
        </nav>
        <ThemeSwitch />
        <a className="signin" href={login}>
          Sign in <ArrowUpRight size={16} />
        </a>
        <button
          id="hz-toggle"
          aria-expanded={menu}
          aria-controls="hz-nav"
          aria-label="Menu"
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      <main>
        <section className="sky" id="accounts">
          <div className="rays" aria-hidden="true">
            {Array.from({ length: 42 }, (_, i) => (
              <i key={i} style={{ inset: i * 1.16 + "%" }} />
            ))}
          </div>
          <div className="pitch">
            <h1>
              Your money,
              <br />
              in focus.
            </h1>
            <p>
              Switch between checking and savings, follow a transfer and plan
              your next big purchase.
            </p>
            <a className="pill" href="#planning">
              Try the savings planner <ArrowRight size={19} />
            </a>
            <a href={pathFor("personal")}>
              Explore accounts <ArrowUpRight size={17} />
            </a>
          </div>
          <Preview />
        </section>
        <Planner />
        <section className="band transfer" id="transfers">
          <div>
            <b>Transfers</b>
            <h2>Where’s my transfer?</h2>
            <p>
              Use your request reference to check whether a transfer is pending,
              approved or declined. Approval in this demo doesn’t move money.
            </p>
            <a href={pathFor("tracking")}>
              Explore request tracking <ArrowRight />
            </a>
          </div>
          <div className="receipt">
            <small>Sample transfer request</small>
            <strong>$850.00</strong>
            {["Request submitted", "Review pending", "Decision"].map((s, i) => (
              <div key={s}>
                <span>{i + 1}</span>
                {s}
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <Brand />
        <p>
          Horizon Finance US is a demonstration. No real deposits or transfers.
          Use sample details only.
        </p>
        <div>
          {chapters.map((c) => (
            <a key={c.id} href={pathFor(c.id)}>
              {c.name}
            </a>
          ))}
          <a href={pathFor("news")}>Financial news</a>
          <a href={pathFor("finder")}>Find a service</a>
        </div>
      </footer>
    </div>
  );
}
