import Link from "next/link";
import HorizonIdentity from "@/components/HorizonIdentity";
import ThemeSwitch from "@/components/ThemeSwitch";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import "./legacy-home.css";
import "./application.css";

export const metadata = {title: "Apply for a personal account | Horizon Finance US"};
export const dynamic = "force-dynamic";

const products = {
  checking: { label: "Checking", description: "An account for everyday spending and payments.", destination: "HORIZON_CHECKING_APPLICATION_URL" },
  savings: { label: "Savings", description: "An account for money you want to set aside.", destination: "HORIZON_SAVINGS_APPLICATION_URL" }
};

function enrollmentLink(key: string) {
  const value = process.env[key];
  const institution = process.env.HORIZON_APPLICATION_INSTITUTION?.trim();
  const host = process.env.HORIZON_APPLICATION_HOST?.trim().toLowerCase();
  if (!value || !institution || !host) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.host === host && !url.username && !url.password) {
      return {href: url.href, institution, host};
    }
  } catch {}
  return null;
}

export default async function Application({searchParams}: {searchParams: Promise<{account?: string | string[]}>}) {
  const {account} = await searchParams;
  const product = account === "checking" || account === "savings" ? products[account] : null;
  const destination = product && enrollmentLink(product.destination);
  return <div className="hz hz-enroll">
    <header><div className="hz-wrap hz-head"><HorizonIdentity/><ThemeSwitch/><Link className="hz-sign" href="/dashboard/loginpage">Sign in <ArrowRight size={15}/></Link></div></header>
    <main className="hz-wrap hz-app-layout">
      <aside><span className="hz-label">Personal banking</span><h1>Apply for <br/>an account.</h1>
        <ol aria-label="Application steps"><li aria-current={!product ? "step" : undefined}>Choose an account</li><li aria-current={product ? "step" : undefined}>Prepare your application</li><li>Apply with the institution</li></ol>
        <p>Already have a Horizon profile? <Link href="/dashboard/loginpage">Sign in</Link></p>
      </aside>
      <section className="hz-apply-body">
      {!product ? <><h2>Which account would you like?</h2><p>Choose the account that fits what you want to do.</p>
        {Object.entries(products).map(([key,item]) => <Link className="hz-product-link" key={key} href={'/apply?account='+key}><div><h3>{item.label}</h3><p>{item.description}</p></div><ArrowRight aria-hidden="true"/></Link>)}
        <div className="hz-access"><h3>Looking for online access?</h3><p>Create a Horizon profile to sign in and manage your messages and activity.</p><Link className="hz-inline" href="/create-account">Register for online access <ArrowRight size={15}/></Link></div></> :
        <><Link className="hz-back" href="/apply">← Change account</Link><h2>Your {product.label.toLowerCase()} application</h2><p>Have these details ready before you begin.</p>
        <dl><dt>Legal name and date of birth</dt><dd>Use the name shown on your identification.</dd>
        <dt>Address and identification number</dt><dd>Have your street address and taxpayer identification number ready. For non-U.S. persons, the institution may accept a passport or another qualifying government-issued identifier.</dd>
        <dt>Proof of identity</dt><dd>The institution may ask to see a driver’s license, passport or another identifying document as part of its review.</dd></dl>
        <p className="hz-notice">The institution uses identifying information to verify who is opening the account. Review its eligibility criteria, fees, account agreement and privacy notice before submitting.</p>
        {destination ? <div className="hz-access"><h3>Continue with {destination.institution}</h3><p>You’ll complete the application on {destination.host}. Enter identification details directly there.</p><a className="hz-action" href={destination.href}>Continue application <ArrowUpRight size={17}/></a></div> :
          <div className="hz-access"><h3>Applications are currently closed</h3><p>Horizon is not accepting {product.label.toLowerCase()} applications at this time.</p><Link className="hz-inline" href="/">Return to Horizon <ArrowRight size={15}/></Link></div>}
        </>}
      </section>
    </main>
  </div>;
}
