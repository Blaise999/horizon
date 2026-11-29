import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import HorizonIdentity from "@/components/HorizonIdentity";
import ThemeSwitch from "@/components/ThemeSwitch";
import "./horizon-home.css";

const login = "/dashboard/loginpage";
const enrollment = "/create-account";
const photo = (id:number,width:number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

const stories = [
  {publisher:"Walmart", date:"2026-11-19", displayDate:"Nov 19, 2026", title:"Walmart lifts its full-year outlook as online sales grow 17%", summary:"Quarterly revenue reached $188.8 billion, with U.S. online sales up 23% from a year earlier.", image:5498236, alt:"Shoppers with carts in a grocery aisle", url:"https://stock.walmart.com/sec-filings/all-sec-filings/content/0000104169-26-000168/earningsreleasefy27q3.htm"},
  {publisher:"Mastercard", date:"2026-10-29", displayDate:"Oct 29, 2026", title:"Mastercard’s quarterly revenue rises 14% to $9.8 billion", summary:"The payments company recorded $4.6 billion in net income for the third quarter.", image:7621131, alt:"Hands holding a payment card at a checkout terminal", url:"https://investor.mastercard.com/files/content_files/3Q26-Mastercard-Earnings-Release.pdf"},
  {publisher:"Visa", date:"2026-10-27", displayDate:"Oct 27, 2026", title:"Visa publishes its fourth-quarter and full-year results", summary:"Visa released its fiscal 2026 earnings materials and held a webcast to discuss the year’s performance.", image:259200, alt:"Close-up of payment cards beside a wallet", url:"https://investor.visa.com/news/news-details/2026/Visa-Fiscal-Fourth-Quarter-and-Full-Year-2026-Financial-Results/default.aspx"}
];

export default function HorizonHome() {
  return <div className="he hf">
    <a href="#content" className="he-skip">Skip to content</a>
    <header className="he-header"><div className="he-wrap hf-bar"><HorizonIdentity/>
      <nav aria-label="Main navigation"><a href="#accounts">Account services</a><a href="#news">Financial news</a></nav>
      <ThemeSwitch/><Link className="hf-sign" href={login}>Sign in <ArrowRight size={16}/></Link>
    </div></header>
    <main id="content">
      <section className="hf-hero"><div className="hf-hero-copy"><span className="he-kicker">Horizon Finance US</span>
        <h1>Your account,<br/>at a glance.</h1>
        <p>Review balances, follow a transfer request, and read messages from your account team.</p>
        <div className="hf-actions"><Link className="hf-cta" href={login}>Sign in to Horizon <ArrowRight size={17}/></Link><Link href={enrollment}>Register for access ↗</Link></div>
      </div><figure><img fetchPriority="high" src={photo(5108585,1440)} alt="Wall Street and Water Street signs in New York City"/><figcaption>Wall Street, New York</figcaption></figure></section>
      <section id="accounts" className="he-wrap hf-services"><h2>Account services</h2>
        <div className="hf-service-grid">{[
          ["Account activity","Review entries by account and date, with amounts and references in one place.","View activity","/dashboard/activity"],
          ["Transfer requests","Follow each request from submission through review and see the recorded decision.","Track a request","/dashboard/transfers"],
          ["Account messages","Find notices about your application, account activity, and transfer reviews.","Open messages","/notifications"]
        ].map(([title,body,label,url])=><article key={title}><h3>{title}</h3><p>{body}</p><Link href={url}>{label} <ArrowRight size={16}/></Link></article>)}</div>
      </section>
      <section id="news" className="hf-news"><div className="he-wrap"><header><span className="he-kicker">Markets &amp; companies</span><h2>Financial news</h2></header>
        <div className="hf-stories">{stories.map(story=><article key={story.url}><a href={story.url} target="_blank" rel="noopener noreferrer">
          <img loading="lazy" src={photo(story.image,800)} alt={story.alt} width="800" height="490"/>
          <div className="hf-meta">{story.publisher} <span>·</span> <time dateTime={story.date}>{story.displayDate}</time></div>
          <h3>{story.title}</h3></a><p>{story.summary}</p><a className="hf-source" href={story.url} target="_blank" rel="noopener noreferrer">Read the release <ArrowUpRight size={15}/></a></article>)}</div>
      </div></section>
      <section className="he-wrap hf-enroll"><div><h2>Register for account access</h2><p>Choose checking or savings, review your details, and submit your application. Sign back in to see the decision.</p></div><Link className="hf-cta" href={enrollment}>Start registration <ArrowRight size={17}/></Link></section>
    </main>
    <footer className="hf-footer"><div className="he-wrap"><HorizonIdentity light/><span>© 2026 Horizon Finance US</span><Link href={login}>Client sign in</Link></div></footer>
  </div>;
}
