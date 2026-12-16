"use client";
import Link from "next/link";
import HorizonIdentity from "@/components/HorizonIdentity";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode, type ComponentType } from "react";
import { ArrowLeftRight, Bell, ChevronDown, CircleHelp, CreditCard, LayoutDashboard, LogOut, Menu, Settings2, ShieldCheck, X, Activity, MessageSquare, RefreshCw, Check, Search } from "lucide-react";
import { signOut, markRead, type Notice } from "@/libs/horizon";
import { supabase } from "@/libs/supabase";
import { useWorkspaceProfile, refreshWorkspaceProfile } from "./useWorkspaceProfile";

import "./dashboard.css";

type Item = { href: string; title: string; icon: ComponentType<{size?:number;strokeWidth?:number}> };
const MAIN: Item[] = [
  { href:"/dashboard/dashboard",title:"Overview",icon:LayoutDashboard },
  { href:"/dashboard/accounts",title:"Accounts",icon:CreditCard },
  { href:"/dashboard/transfers",title:"Transfers",icon:ArrowLeftRight },
  { href:"/dashboard/activity",title:"Transactions",icon:Activity },
  { href:"/notifications",title:"Messages",icon:MessageSquare },
];
const OTHER: Item[] = [
  { href:"/dashboard/security-center",title:"Security center",icon:ShieldCheck },
  { href:"/dashboard/settings",title:"Settings",icon:Settings2 },
  { href:"/dashboard/support",title:"Help & support",icon:CircleHelp },
];
export function Brand({light=false}:{light?:boolean}) {
  return <HorizonIdentity light={light}/>;
}
function useInbox(userId?:string) {
 const [items,setItems]=useState<Notice[]>([]),[count,setCount]=useState(0),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const revision=useRef(0);
 const refresh=useCallback(async()=>{if(!userId)return;const n=++revision.current;try{
 const db=supabase();const [rows,unread]=await Promise.all([db.from("notifications").select("*").eq("user_id",userId).order("created_at",{ascending:false}).limit(50),db.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",userId).is("read_at",null)]);
 if(rows.error)throw rows.error;if(unread.error)throw unread.error;if(n!==revision.current)return;setItems((rows.data||[]) as Notice[]);setCount(unread.count||0);setError("");
 }catch{if(n===revision.current)setError("Messages could not refresh. Try again.");}},[userId]);
 useEffect(()=>{setItems([]);setCount(0);if(!userId)return;void refresh();const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void refresh()},20000);const update=()=>void refresh();window.addEventListener("focus",update);window.addEventListener("horizon:inbox-changed",update);return()=>{revision.current++;window.clearInterval(timer);window.removeEventListener("focus",update);window.removeEventListener("horizon:inbox-changed",update)}},[userId,refresh]);
 const read=async(ids:string[])=>{if(!ids.length)return;setBusy(true);try{await markRead(ids);await refresh();window.dispatchEvent(new Event("horizon:inbox-changed"));}catch{setError("Could not mark messages as read.");}finally{setBusy(false)}};
 return {items,count,error,busy,refresh,read};
}
// Format historical system messages without changing stored records or chat content.
export function noticeCopy(n:Notice) {
 const title=n.title, message=n.message;
 if(title==="Transfer approved"){
   if(/^USD [\d.]+ moved to your (checking|savings) ledger\.$/.test(message))
     return message.replace(" ledger."," account.");
   if(/^USD [\d.]+ deducted from your simulated ledger\./.test(message))
     return message.split(" deducted")[0]+" was deducted from your balance.";
   if(message.startsWith("Your internal ledger was debited.")||message.startsWith("Your internal account ledger has been debited."))
     return "Your balance has been updated.";
 }
 if(title==="Internal transfers enabled" && /^Your simulated (checking|savings) ledger is ready/.test(message))
   return message.replace("Your simulated ","Your ").replace(" ledger is ready"," account is ready");
 if(title==="Application reviewed")return message.replace("Horizon workspace application","Horizon application");
 if(title==="Workspace access updated")return message.replace("Your workspace","Your account");
 if(title==="Transfer request received"&&message.startsWith("Your request is pending review."))return "Your transfer is awaiting review.";
 if(title==="Transfer awaiting review")return message.replace(/^INTERNAL ·/,"Between accounts ·").replace(/^BILLPAY ·/,"Bill payment ·");
 return message;
}
export function noticeTitle(title:string) {
 return title==="Workspace access updated"?"Account access updated":title==="Internal transfers enabled"?"Transfers between accounts enabled":title;
}
export function NoticeLink({notice,admin}:{notice:Notice;admin:boolean}) {
 const {ticket_id:ticket,transfer_id:transfer}=notice;
 if(!ticket&&!transfer)return null;
 const url=ticket
   ? (admin?"/Admin":"/dashboard/support")+"?ticket="+encodeURIComponent(ticket)
   : (admin?"/Admin?transfer=":"/dashboard/transfers/")+encodeURIComponent(transfer!);
 // Reopen even when a different conversation is already selected on this route.
 return <a className="hd-link" href={url}>{ticket?"View conversation":"View transfer"}</a>;
}
function InboxDrawer({inbox,onClose,admin}:{admin:boolean;inbox:ReturnType<typeof useInbox>;onClose:()=>void}){
 const [query,setQuery]=useState(""),[unread,setUnread]=useState(false);
 const closeRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{closeRef.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose()};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[onClose]);
 const shown=inbox.items.filter(n=>(!unread||!n.read_at)&&[n.title,n.message].some(t=>t.toLowerCase().includes(query.toLowerCase())));
 return <div className="hd-inbox-drawer" role="region" aria-label="Message center"><div className="hd-inbox-head"><div><small>HORIZON FINANCE US</small><h2>Messages</h2><p>{inbox.count} unread · Account updates</p></div><button ref={closeRef} className="hd-icon-button" aria-label="Close messages" onClick={onClose}><X size={20}/></button></div><div className="hd-inbox-search"><Search size={16}/><input placeholder="Find a message" aria-label="Find a message" value={query} onChange={e=>setQuery(e.target.value)}/><button className="hd-icon-button" aria-label="Refresh messages" onClick={()=>void inbox.refresh()}><RefreshCw size={15}/></button></div><div className="hd-inbox-controls"><button className={"hd-filter "+(!unread?"is-selected":"")} onClick={()=>setUnread(false)}>All</button><button className={"hd-filter "+(unread?"is-selected":"")} onClick={()=>setUnread(true)}>Unread</button><button className="hd-filter" disabled={inbox.busy||!inbox.items.some(n=>!n.read_at)} onClick={()=>void inbox.read(inbox.items.filter(n=>!n.read_at).map(n=>n.id))}><Check size={14}/> Mark visible as read</button></div>{inbox.error&&<p className="hd-alert hd-alert-error" role="alert">{inbox.error}</p>}<div className="hd-inbox-list">{shown.length?shown.map(n=><article key={n.id} className={"hd-inbox-item "+(!n.read_at?"is-new":"")}><div className="hd-inbox-item-top"><strong>{noticeTitle(n.title)}</strong>{!n.read_at&&<i aria-label="Unread"/>}</div><p>{noticeCopy(n)}</p><NoticeLink notice={n} admin={admin}/><div className="hd-inbox-item-bottom"><time>{shortDate(n.created_at)}</time>{!n.read_at&&<button disabled={inbox.busy} onClick={()=>void inbox.read([n.id])}>Mark read</button>}</div></article>):<div className="hd-inbox-empty"><MessageSquare size={30}/><strong>{query?"No matching messages":"All caught up"}</strong><p>Account notices and review updates appear here.</p></div>}</div><div className="hd-inbox-foot"><Link href="/notifications" onClick={onClose}>Open full message center →</Link><small>Never share your password or verification codes.</small></div></div>;
}
function PreviewNotice() {
  return (
    <aside className="hd-preview" aria-label="Security notice">
      <strong>Stay Safe:</strong>
      <span>
        We will never request your PIN, password, OTP, or BVN via call, SMS, or
        email. Never share your security codes with anyone.
      </span>
    </aside>
  );
}
function Greeting({first}:{first:string}) {
  const [hour,setHour]=useState<number|null>(null);
  useEffect(()=>{
    const tick=()=>setHour(new Date().getHours());
    tick();
    const timer=window.setInterval(tick,60000);
    return ()=>window.clearInterval(timer);
  },[]);
  const salutation=hour===null?"Welcome":hour<12?"Good morning":hour<18?"Good afternoon":"Good evening";
  const name=first?.trim().split(/\s+/)[0];
  return <>{salutation}{name ? ", "+name : ""}</>;
}
export function Shell({children,active,title,eyebrow,subtitle}:{children:ReactNode;active?:string;title:string;eyebrow?:string;subtitle?:string}) {
  const path=usePathname(); const router=useRouter();
  const {profile,error}=useWorkspaceProfile(); const [open,setOpen]=useState(false);
  useEffect(()=>{if(error.includes("Please sign in"))router.replace(path.startsWith("/Admin")?"/Adminlogin":"/dashboard/loginpage");},[error,router,path]);
  const messages=useInbox(profile?.id);const inbox={...messages,busy:messages.busy||!!profile?.view_only}; const [messagesOpen,setMessagesOpen]=useState(false); const closeMessages=useCallback(()=>setMessagesOpen(false),[]);
  const nav=(items:Item[])=>items.map(({href,title,icon:Icon})=><Link href={href} onClick={()=>setOpen(false)} className={`hd-nav-link ${(active||path)===href?"is-active":""}`} aria-current={(active||path)===href?"page":undefined} key={href}><Icon size={19} strokeWidth={1.8}/><span>{title}</span>{href==="/notifications"&&inbox.count>0&&<span className="hd-nav-unread">{inbox.count>99?"99+":inbox.count}</span>}</Link>);
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)void refreshWorkspaceProfile(true)},15000);return()=>clearInterval(timer)},[]);
  if(error)return <div className="hd-boot"><Brand/><h2>Account access</h2><p role="alert">{error}</p><button className="hd-btn" onClick={()=>void refreshWorkspaceProfile(true)}>Retry</button><Link href={path.startsWith("/Admin")?"/Adminlogin":"/dashboard/loginpage"}>Sign in</Link></div>;
  if(!profile)return <div className="hd-boot"><div className="hd-spinner"/>Loading your dashboard…</div>;
  if(profile.role !== "admin" && profile.application_status !== "approved") return <main className="hd-boot"><Brand/><PreviewNotice/><h1><Greeting first={profile.first_name}/></h1><strong>Application status</strong><p>{profile.application_status==="rejected"?"Your application was declined.":"Your application is awaiting review."}</p><button className="hd-btn" onClick={()=>void refreshWorkspaceProfile(true)}>Refresh status</button><button onClick={async()=>{await signOut();router.replace("/dashboard/loginpage");}}>Sign out</button></main>;
  const initials=((profile.first_name?.[0]||"")+(profile.last_name?.[0]||"")).toUpperCase()||"H";
  return <div className="hd-app"><aside className={`hd-sidebar ${open?"hd-sidebar-open":""}`}>
    <div className="hd-side-top"><Brand light/><button className="hd-mobile-close" onClick={()=>setOpen(false)} aria-label="Close menu"><X size={20}/></button></div>
    <div className="hd-workspace-tag">{profile.role==="admin"?"Administration":"Personal banking"}</div><div className="hd-side-label">ACCOUNTS & TRANSFERS</div><nav className="hd-nav">{nav(MAIN)}</nav>
    <div className="hd-side-label hd-side-label-second">SETTINGS & SUPPORT</div><nav className="hd-nav">{nav(OTHER)}{profile.role==="admin"&&<Link href="/Admin" className="hd-nav-link"><ShieldCheck size={19}/>Admin console</Link>}</nav>
    <div className="hd-side-bottom"><div className="hd-security"><ShieldCheck size={23}/><div><strong>Account access</strong><p>Signed in</p></div></div><button className="hd-logout" onClick={async()=>{await signOut();router.replace("/dashboard/loginpage");}}><LogOut size={17}/>Sign out</button></div>
  </aside>
  {open&&<button aria-label="Close navigation" className="hd-overlay" onClick={()=>setOpen(false)}/>}
  <div className="hd-main"><header className="hd-topbar"><div className="hd-topbar-left"><button className="hd-icon-button hd-menu" onClick={()=>setOpen(true)} aria-label="Open navigation"><Menu size={22}/></button><span className="hd-topbar-breadcrumb">Horizon <span>/</span> <strong>{title}</strong></span></div><div className="hd-header-actions"><Link href="/dashboard/support" aria-label="Help and support" className="hd-icon-button"><CircleHelp size={20}/></Link><button className="hd-icon-button hd-message-trigger" aria-label={`Messages, ${inbox.count} unread`} aria-expanded={messagesOpen} onClick={()=>{setMessagesOpen(v=>!v);void inbox.refresh()}}><MessageSquare size={20}/>{inbox.count>0&&<span className="hd-unread">{inbox.count>99?"99+":inbox.count}</span>}</button><Link href="/dashboard/settings" className="hd-identity"><span className="hd-avatar">{initials}</span><span className="hd-identity-name">{profile.first_name||"Account"}<small>Account profile</small></span><ChevronDown size={15}/></Link></div></header>
  <main className="hd-content"><PreviewNotice/>{profile.view_only&&<div className="hd-alert" role="status">View-only access · {profile.access_reason||"Account review in progress"}. You can review your records. Account edits and new requests are paused.</div>}

 <div className="hd-page-intro"><div><div className="hd-eyebrow">{eyebrow||"HORIZON FINANCE US"}</div><h1>{path==="/dashboard/dashboard"?<Greeting first={profile.first_name}/>:title}</h1>{subtitle&&<p>{subtitle}</p>}</div></div>{children}</main></div>{messagesOpen&&<InboxDrawer admin={profile.role==="admin"} inbox={inbox} onClose={closeMessages}/>}<style>{` .hd-demo-banner{display:flex;gap:8px;align-items:center;background:#eaf2ee;border:1px solid #cfdfd6;color:#245144;border-radius:10px;padding:11px 14px;font-size:12px;margin-bottom:18px}.hd-demo-banner svg{flex-shrink:0}.hd-nav-unread{margin-left:auto;color:#092c28;background:#a8f1d6;border-radius:12px;font-size:10px;padding:3px 7px}.hd-message-trigger{position:relative}.hd-unread{position:absolute;top:-5px;right:-5px;border-radius:20px;background:#cc4250;color:white;font:700 10px/1.6 Arial;padding:0 5px;min-width:16px}.hd-inbox-drawer{position:fixed;z-index:95;top:78px;right:18px;width:min(430px,calc(100vw - 24px));max-height:calc(100dvh - 96px);display:flex;flex-direction:column;background:#fff;color:#18343c;border:1px solid #dbe6e1;box-shadow:0 24px 80px #0b283a35;border-radius:18px;overflow:hidden}.hd-inbox-head{display:flex;justify-content:space-between;align-items:flex-start;padding:23px;background:#0e3439;color:white}.hd-inbox-head small{font-size:10px;letter-spacing:.16em;color:#a8f1d6}.hd-inbox-head h2{font-size:28px;font-weight:750;letter-spacing:-.05em;margin:5px 0}.hd-inbox-head p{color:#c4dbd5;font-size:12px}.hd-inbox-head button{color:white;background:#ffffff17;border:0}.hd-inbox-search{margin:15px 16px 8px;display:flex;gap:10px;align-items:center;border:1px solid #dce5e0;border-radius:10px;padding:4px 9px;color:#54776d}.hd-inbox-search input{flex:1;min-width:0;border:0;background:#fff;color:#173d35;font-size:13px;outline:none}.hd-inbox-controls{display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 12px}.hd-inbox-controls button{display:flex;align-items:center;gap:5px}.hd-inbox-list{overflow-y:auto;min-height:120px;padding:0 16px}.hd-inbox-item{padding:15px 13px;border-bottom:1px solid #e4ebe7;overflow-wrap:anywhere}.hd-inbox-item.is-new{background:#edf6f1;border-radius:10px}.hd-inbox-item-top,.hd-inbox-item-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px}.hd-inbox-item-top strong{font-size:13px}.hd-inbox-item-top i{width:8px;height:8px;flex-shrink:0;background:#22856a;border-radius:50%}.hd-inbox-item p{color:#526963;font-size:13px;line-height:1.55;white-space:pre-wrap;margin:8px 0}.hd-inbox-item-bottom{font-size:11px;color:#667c73}.hd-inbox-item-bottom button{color:#186c54;border:0;background:transparent;font-weight:700}.hd-inbox-empty{display:grid;justify-items:center;gap:8px;padding:35px 12px;text-align:center;color:#547369;font-size:13px}.hd-inbox-foot{padding:16px;border-top:1px solid #e2ebe6;display:grid;gap:7px;background:#f7faf8}.hd-inbox-foot a{color:#175d49;font-weight:700;font-size:13px}.hd-inbox-foot small{font-size:11px;color:#526b60}@media(max-width:600px){.hd-inbox-drawer{right:12px;top:68px;max-height:calc(100dvh - 80px)}}`}</style></div>;
}
export const usd=(value:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(Number(value)||0);
export const shortDate=(date:string)=>new Date(date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
export const timeAgo=(date:string)=>new Date(date).toLocaleDateString("en-US",{month:"short",day:"numeric"});
export function Status({value}:{value:string}) { return <span className={`hd-status hd-status-${value.toLowerCase()}`}>{value}</span>; }
export function Empty({title,body}:{title:string;body:string}) {return <div className="hd-empty"><div className="hd-empty-icon"><CreditCard size={25}/></div><strong>{title}</strong><p>{body}</p></div>}
