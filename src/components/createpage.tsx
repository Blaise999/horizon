"use client";
import EditorialWordmark from "@/components/EditorialWordmark";
import Link from "next/link";
import { useRef, useState, type ReactNode, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileText,
  Fingerprint,
  Globe2,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  Wallet,
  Activity,
  ChevronRight,
  Loader2,
} from "lucide-react";
import styles from "./enrollment.module.css";
import { submitApplication } from "@/app/create-account/register";
import { profileError } from "@/libs/preview-profile";

const STEPS = [
  {
    title: "Account setup",
    desc: "Product and profile",
    icon: CreditCard,
    heading: "Choose your account",
  },
  {
    title: "Identity",
    desc: "Applicant information",
    icon: Fingerprint,
    heading: "Check your details",
  },
  {
    title: "Residence",
    desc: "Residential information",
    icon: MapPin,
    heading: "Confirm residence",
  },
  {
    title: "Tax residency",
    desc: "Tax classification",
    icon: Globe2,
    heading: "Tax residency",
  },
  {
    title: "Finances",
    desc: "Income and source of funds",
    icon: Wallet,
    heading: "Financial profile",
  },
  {
    title: "Account activity",
    desc: "Expected usage",
    icon: Activity,
    heading: "Expected account activity",
  },
  {
    title: "Declarations",
    desc: "Ownership and screening",
    icon: ShieldCheck,
    heading: "Declarations",
  },
  {
    title: "Documents",
    desc: "Upload scans",
    icon: FileText,
    heading: "Attach documents",
  },
  {
    title: "Final review",
    desc: "Review the application",
    icon: ClipboardCheck,
    heading: "Review your application",
  },
] as const;

const INITIAL = {
  delivery: "Online statements",
  alerts: "All activity",
  product: "Checking",
  desk: "No referral",
  identity: false,
  residence: "",
  tax: "",
  employment: "",
  funds: "",
  purpose: "",
  activity: "",
  declaration: "",
  consent: false,
};
type Draft = typeof INITIAL;
function Group({
  title,
  children,
  description,
}: {
  title: string;
  children: ReactNode;
  description?: string;
}) {
  return (
    <fieldset className={styles.group}>
      <legend>{title}</legend>
      {description && <p className={styles.hint}>{description}</p>}
      {children}
    </fieldset>
  );
}
function Choices({
  items,
  value,
  onChange,
  label,
}: {
  items: { name: string; desc?: string }[];
  value: string;
  onChange: (s: string) => void;
  label: string;
}) {
  return (
    <div className={styles.choices} role="group" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.name}
          type="button"
          aria-pressed={value === item.name}
          className={`${styles.choice} ${value === item.name ? styles.selected : ""}`}
          onClick={() => onChange(item.name)}
        >
          <span className={styles.choiceMark}>
            {value === item.name && <Check size={15} />}
          </span>
          <span>
            <strong>{item.name}</strong>
            {item.desc && <small>{item.desc}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}
function CheckRow({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className={styles.checkRow}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}
function Facts({ items }: { items: [string, string][] }) {
  return (
    <dl className={styles.facts}>
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export default function CreatePage() {
  const [draft, setDraft] = useState<Draft>(INITIAL),
    [step, setStep] = useState(0),
    [error, setError] = useState(""),
    [complete, setComplete] = useState(false);
  const [email, setEmail] = useState(""),
    [phone, setPhone] = useState(""),
    [birth, setBirth] = useState(""),
    [busy, setBusy] = useState(false),
    [address, setAddress] = useState(""),
    [scans, setScans] = useState<string[]>([]);
  async function attach(file?: File) {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      if (
        file.size > 12000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error();
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      const scan = canvas.toDataURL("image/jpeg", 0.78);
      if (scans.join("").length + scan.length > 800000) {
        setError(
          "Scans exceed 600 KB after compression. Crop the photo or use fewer pages.",
        );
        return;
      }
      setScans([...scans, scan]);
      update("consent", false);
    } catch {
      setError("Choose a readable JPEG, PNG or WebP up to 12 MB.");
    } finally {
      setBusy(false);
    }
  }
  const [first, setFirst] = useState(""),
    [last, setLast] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const [country, setCountry] = useState("");
  const person = {
    name: [first.trim(), last.trim()].join(" "),
    country: country.trim(),
    address: address.trim(),
    email: email.trim(),
    birth,
  };
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({
      ...d,
      [key]: value,
      consent: key === "consent" ? (value as boolean) : false,
    }));
    setError("");
  }
  function navigate(n: number) {
    if (busy) return;
    setStep(n);
    setError("");
    setTimeout(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "center" });
    }, 0);
  }
  function validate(n: number) {
    switch (n) {
      case 0:
        return (
          profileError({ first, last, phone, email, birth }) ||
          (country.trim() ? "" : "Enter a country of residence.")
        );
      case 1:
        return draft.identity ? "" : "Confirm your profile details.";
      case 2:
        return !address.trim()
          ? "Enter your complete address."
          : draft.residence
            ? ""
            : "Select your residential history.";
      case 3:
        return draft.tax ? "" : "Select your tax residency.";
      case 4:
        return draft.employment && draft.funds
          ? ""
          : "Select your employment status and source of funds.";
      case 5:
        return draft.purpose && draft.activity
          ? ""
          : "Choose an account purpose and activity range.";
      case 6:
        return draft.declaration ? "" : "Choose a declaration.";
      case 7:
        return scans.length ? "" : "Attach at least one scan.";
      case 8:
        return draft.consent ? "" : "Confirm submission.";
      default:
        return "";
    }
  }
  async function next(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const problem = validate(step);
    if (problem) {
      setError(problem);
      return;
    }
    if (step !== STEPS.length - 1) {
      navigate(step + 1);
      return;
    }
    for (let i = 0; i < STEPS.length; i++) {
      const issue = validate(i);
      if (issue) {
        navigate(i);
        setError(issue);
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      const { identity, consent, ...answers } = draft;
      if (!identity) return;
      const problem = await submitApplication({
        first,
        last,
        email,
        phone,
        birth,
        address,
        country,
        answers,
        consent,
        scans,
      });
      if (problem) {
        setError(problem);
        return;
      }
    } catch {
      setError(
        "Could not confirm submission. Check with support before retrying.",
      );
      return;
    } finally {
      setBusy(false);
    }
    setScans([]);
    setAddress("");

    setDraft(INITIAL);
    setCountry("");
    setFirst("");
    setLast("");
    setEmail("");
    setBirth("");
    setPhone("");
    setComplete(true);
    setTimeout(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "center" });
    }, 0);
  }

  const summary: [string, string][][] = [
    [
      ["Statements", draft.delivery],
      ["Notifications", draft.alerts],
      ["Product", `${draft.product} · USD`],
      ["Full name", person.name],
      ["Referral choice", draft.desk],
    ],
    [
      ["Applicant", person.name],
      ["Email", person.email],
      ["Phone", phone],
      ["Date of birth", person.birth],
      ["Identity", "Reviewed"],
    ],
    [
      ["Country", person.country],
      ["Address", person.address],
      ["Residence", draft.residence],
    ],
    [["Tax classification", draft.tax]],
    [
      ["Employment", draft.employment],
      ["Source of funds", draft.funds],
    ],
    [
      ["Purpose", draft.purpose],
      ["Monthly activity", draft.activity],
    ],
    [["Declaration", draft.declaration]],
    [["Scans attached", String(scans.length)]],
  ];
  return (
    <div className={styles.enrollment}>
      <aside className={styles.sidebar}>
        <EditorialWordmark className={styles.brand} />
        <div className={styles.sideIntro}>
          <h2>Create a profile</h2>
        </div>
        <nav aria-label="Application steps">
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  disabled={busy || complete || i > step}
                  aria-current={!complete && i === step ? "step" : undefined}
                  onClick={() => navigate(i)}
                  className={`${styles.step} ${!complete && i === step ? styles.active : ""}`}
                >
                  <span
                    className={`${styles.stepIcon} ${complete || i < step ? styles.done : ""}`}
                  >
                    {complete || i < step ? (
                      <Check size={16} />
                    ) : (
                      <s.icon size={17} />
                    )}
                  </span>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.desc}</small>
                  </span>
                  {!complete && i === step && (
                    <ChevronRight size={16} className={styles.chevron} />
                  )}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </aside>
      <main className={styles.main}>
        <header className={styles.top}>
          <span>
            <LockKeyhole size={16} /> Create profile
          </span>
          <Link href="/login">
            Already registered? <strong>Sign in</strong>
          </Link>
        </header>
        <div className={styles.body}>
          <div className={styles.notice}>
            <ShieldCheck size={19} />
            <span>
              <strong style={{ fontSize: 20, display: "block" }}>
                Development application
              </strong>
              Use fictional details, sample documents and a test inbox you
              control. An administrator reviews each submission.
            </span>
          </div>
          <div className={styles.progressLine}>
            <span>
              {complete
                ? "Application submitted"
                : `STEP ${step + 1} OF ${STEPS.length}`}
            </span>
            <span>
              {complete
                ? "100%"
                : `${Math.round(((step + 1) / STEPS.length) * 100)}%`}
            </span>
          </div>
          <div
            className={styles.progress}
            role="progressbar"
            aria-label="Application progress"
            aria-valuemin={0}
            aria-valuemax={STEPS.length}
            aria-valuenow={complete ? STEPS.length : step + 1}
          >
            <span
              style={{
                width: `${complete ? 100 : ((step + 1) / STEPS.length) * 100}%`,
              }}
            />
          </div>
          {complete ? (
            <section className={styles.panel}>
              <div className={styles.successIcon}>
                <CheckCircle2 size={40} />
              </div>
              <h1 ref={heading} tabIndex={-1}>
                Application submitted
              </h1>
              <p role="status">
                An administrator will review your details and scans. If
                approved, you’ll receive an invitation by email.
              </p>
              <div className={styles.status}>
                <span>Status</span>
                <strong>Pending review</strong>
              </div>
            </section>
          ) : (
            <section className={styles.panel}>
              <div className={styles.sectionIcon}>
                {(() => {
                  const Icon = STEPS[step].icon;
                  return <Icon size={25} />;
                })()}
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {STEPS[step].heading}
              </h1>
              <form onSubmit={next}>
                <fieldset className={styles.stepFields} disabled={busy}>
                  {step === 0 && (
                    <>
                      <Group title="Account type">
                        <Choices
                          label="Account type"
                          value={draft.product}
                          onChange={(v) => update("product", v)}
                          items={[
                            {
                              name: "Checking",
                              desc: "USD · Everyday spending",
                            },
                            { name: "Savings", desc: "USD · Future expenses" },
                          ]}
                        />
                      </Group>
                      <Group title="Statements">
                        <Choices
                          label="Statements"
                          value={draft.delivery}
                          onChange={(v) => update("delivery", v)}
                          items={[
                            { name: "Online statements" },
                            { name: "Paper statements" },
                          ]}
                        />
                      </Group>
                      <Group title="Activity alerts">
                        <Choices
                          label="Activity alerts"
                          value={draft.alerts}
                          onChange={(v) => update("alerts", v)}
                          items={[
                            { name: "All activity" },
                            { name: "Security alerts only" },
                          ]}
                        />
                      </Group>
                      <Group
                        title="About you"
                        description="Use a sample name, phone number and date of birth."
                      >
                        <div className={styles.inputGrid}>
                          <label className={styles.field}>
                            First name
                            <input
                              autoComplete="off"
                              required
                              maxLength={60}
                              value={first}
                              onChange={(e) => {
                                setFirst(e.target.value);
                                update("identity", false);
                              }}
                            />
                          </label>
                          <label className={styles.field}>
                            Last name
                            <input
                              autoComplete="off"
                              required
                              maxLength={60}
                              value={last}
                              onChange={(e) => {
                                setLast(e.target.value);
                                update("identity", false);
                              }}
                            />
                          </label>
                          <label className={styles.field}>
                            Phone number
                            <input
                              type="tel"
                              autoComplete="off"
                              required
                              maxLength={40}
                              placeholder="+1 202 555 0147"
                              value={phone}
                              onChange={(e) => {
                                setPhone(e.target.value);
                                update("identity", false);
                              }}
                            />
                          </label>
                          <label className={styles.field}>
                            Date of birth
                            <input
                              type="date"
                              min="1900-01-01"
                              autoComplete="off"
                              required
                              value={birth}
                              onChange={(e) => {
                                setBirth(e.target.value);
                                update("identity", false);
                              }}
                            />
                          </label>
                          <label className={styles.field}>
                            Email address
                            <input
                              type="email"
                              autoComplete="off"
                              required
                              maxLength={254}
                              value={email}
                              onChange={(e) => {
                                setEmail(e.target.value);
                                update("identity", false);
                              }}
                            />
                          </label>
                          <label className={styles.field}>
                            Country of residence
                            <input
                              autoComplete="off"
                              required
                              maxLength={80}
                              value={country}
                              onChange={(e) => {
                                setCountry(e.target.value);
                                update("identity", false);
                              }}
                            />
                          </label>
                        </div>
                      </Group>
                      <Group title="Referral">
                        <Choices
                          label="Referral"
                          value={draft.desk}
                          onChange={(v) => update("desk", v)}
                          items={[
                            { name: "No referral", desc: "No referral" },
                            { name: "Referred", desc: "Referred by someone" },
                          ]}
                        />
                      </Group>
                    </>
                  )}
                  {step === 1 && (
                    <>
                      <Facts
                        items={[
                          ["Applicant", person.name],
                          ["Date of birth", birth],
                          ["Phone", phone],
                          ["Email", person.email],
                          ["Country of residence", person.country],
                        ]}
                      />
                      <Group title="Confirmation">
                        <CheckRow
                          checked={draft.identity}
                          onChange={(v) => update("identity", v)}
                        >
                          I checked my profile details.
                        </CheckRow>
                      </Group>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <Facts items={[["Country", person.country]]} />
                      <label className={styles.field}>
                        Full residential address, including city, state and
                        postal code
                        <input
                          required
                          maxLength={300}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                        />
                      </label>
                      <Group title="Residential history">
                        <Choices
                          label="Residential history"
                          value={draft.residence}
                          onChange={(v) => update("residence", v)}
                          items={[
                            {
                              name: "Established resident",
                              desc: "At the same address for over one year",
                            },
                            {
                              name: "Recently relocated",
                              desc: "Additional review",
                            },
                          ]}
                        />
                      </Group>
                    </>
                  )}
                  {step === 3 && (
                    <Group title="Tax classification">
                      <Choices
                        label="Tax classification"
                        value={draft.tax}
                        onChange={(v) => update("tax", v)}
                        items={[
                          {
                            name: "Single tax residence",
                            desc: "One jurisdiction",
                          },
                          {
                            name: "Multiple tax residences",
                            desc: "Additional review",
                          },
                          { name: "U.S. person", desc: "U.S. tax review" },
                        ]}
                      />
                    </Group>
                  )}
                  {step === 4 && (
                    <>
                      <Group title="Employment">
                        <Choices
                          label="Employment"
                          value={draft.employment}
                          onChange={(v) => update("employment", v)}
                          items={[
                            { name: "Employed" },
                            { name: "Self-employed" },
                            { name: "Retired" },
                            { name: "Other" },
                          ]}
                        />
                      </Group>
                      <Group title="Source of funds">
                        <Choices
                          label="Source of funds"
                          value={draft.funds}
                          onChange={(v) => update("funds", v)}
                          items={[
                            { name: "Salary" },
                            { name: "Business income" },
                            { name: "Savings" },
                            { name: "Other" },
                          ]}
                        />
                      </Group>
                    </>
                  )}
                  {step === 5 && (
                    <>
                      <Group title="Account purpose">
                        <Choices
                          label="Account purpose"
                          value={draft.purpose}
                          onChange={(v) => update("purpose", v)}
                          items={[
                            { name: "Everyday spending" },
                            { name: "Saving" },
                            { name: "International transfers" },
                            { name: "Digital asset requests" },
                          ]}
                        />
                      </Group>
                      <Group title="Monthly activity">
                        <Choices
                          label="Illustrative activity"
                          value={draft.activity}
                          onChange={(v) => update("activity", v)}
                          items={[
                            { name: "Under $1,000" },
                            { name: "$1,000–$5,000" },
                            { name: "Above $5,000" },
                          ]}
                        />
                      </Group>
                    </>
                  )}
                  {step === 6 && (
                    <Group
                      title="Ownership and screening"
                      description="Select the option that applies."
                    >
                      <Choices
                        label="Declaration"
                        value={draft.declaration}
                        onChange={(v) => update("declaration", v)}
                        items={[
                          {
                            name: "Standard review",
                            desc: "Someone acting on their own behalf",
                          },
                          {
                            name: "Enhanced review",
                            desc: "Additional review required",
                          },
                          {
                            name: "Ownership clarification",
                            desc: "More ownership information required",
                          },
                        ]}
                      />
                    </Group>
                  )}
                  {step === 7 && (
                    <Group
                      title="Document scans"
                      description="Attach 1–4 sample pages. Use a photo of any document, such as proof of address. JPEG, PNG or WebP up to 12 MB each, 600 KB total after compression."
                    >
                      {scans.map((scan, i) => (
                        <div key={i}>
                          <img
                            src={scan}
                            alt={"Page " + (i + 1)}
                            style={{ maxWidth: "100%", maxHeight: 300 }}
                          />
                          <button
                            type="button"
                            className={styles.secondary}
                            onClick={() =>
                              setScans(scans.filter((_, j) => j !== i))
                            }
                          >
                            Remove page {i + 1}
                          </button>
                        </div>
                      ))}
                      {scans.length < 4 && (
                        <div className={styles.inputGrid}>
                          {(["environment", undefined] as const).map(
                            (camera) => (
                              <label
                                key={camera || "file"}
                                className={styles.field}
                              >
                                {camera ? "Take a photo" : "Upload an image"}
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  capture={camera}
                                  onChange={(e) => {
                                    void attach(e.target.files?.[0]);
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            ),
                          )}
                        </div>
                      )}
                    </Group>
                  )}
                  {step === 8 && (
                    <>
                      <div className={styles.review}>
                        {summary.map((items, i) => (
                          <div className={styles.reviewCard} key={i}>
                            <div>
                              <strong>{STEPS[i].title}</strong>
                              <button type="button" onClick={() => navigate(i)}>
                                Edit
                              </button>
                            </div>
                            <Facts items={items} />
                          </div>
                        ))}
                      </div>
                      <CheckRow
                        checked={draft.consent}
                        onChange={(v) => update("consent", v)}
                      >
                        Submit my details, answers and scans for administrator
                        review.
                      </CheckRow>
                    </>
                  )}
                </fieldset>
                {error && (
                  <div className={styles.error} role="alert">
                    {error}
                  </div>
                )}
                <div className={styles.actions}>
                  {step > 0 ? (
                    <button
                      className={styles.secondary}
                      type="button"
                      disabled={busy}
                      onClick={() => navigate(step - 1)}
                    >
                      <ArrowLeft size={18} /> Back
                    </button>
                  ) : (
                    <Link className={styles.secondary} href="/">
                      <ArrowLeft size={18} /> Exit
                    </Link>
                  )}
                  <button
                    className={styles.primary}
                    disabled={busy}
                    type="submit"
                  >
                    {busy
                      ? "Processing…"
                      : step === STEPS.length - 1
                        ? "Submit application"
                        : "Continue"}{" "}
                    {busy ? (
                      <Loader2 className={styles.spin} size={18} />
                    ) : (
                      <ArrowRight size={18} />
                    )}
                  </button>
                </div>
              </form>
            </section>
          )}
          <footer className={styles.footer}>
            <span>Horizon · Profile application</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
