"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { supabase, throwOnError } from "@/libs/supabase";
import { useWorkspaceProfile } from "./useWorkspaceProfile";
import { shortDate } from "./Shell";
type Ticket = {
  id: string;
  subject: string;
  user_id: string;
  updated_at: string;
  status: string;
};
type Post = {
  id: string;
  by_staff: boolean;
  body: string;
  created_at: string;
  ticket_id: string;
};
export default function SupportDesk() {
  const { profile } = useWorkspaceProfile();
  if (!profile) return null;
  return (
    <Desk
      key={profile.id}
      admin={profile.role === "admin"}
      locked={!!profile.view_only}
    />
  );
}
function Desk({ admin, locked }: { admin: boolean; locked: boolean }) {
  const [list, setList] = useState<Ticket[]>([]),
    [thread, setThread] = useState<Post[]>([]),
    [id, setId] = useState(""),
    [ticket, setTicket] = useState<Ticket | null>(null);
  const [subject, setSubject] = useState(""),
    [body, setBody] = useState(""),
    [filter, setFilter] = useState("all"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [limit, setLimit] = useState(15);
  const version = useRef(0);
  const [history,setHistory] = useState(50);
  const [loadError,setLoadError] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const newest = thread[thread.length-1]?.id;
  useEffect(()=>{
    if(log.current && newest) log.current.scrollTop=log.current.scrollHeight;
  },[newest]);
  useEffect(() => {
    setId(new URLSearchParams(location.search).get("ticket") || "");
  }, []);
  const load = useCallback(async () => {
    const n = ++version.current;
    try {
      const db = supabase();
      let q = db
        .from("support_tickets")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(limit + 1);
      if (filter !== "all") q = q.eq("status", filter);
      const [rows, current, replies] = await Promise.all([
        q,
        id
          ? db.from("support_tickets").select("*").eq("id", id).single()
          : null,
        id
          ? db
              .from("support_posts")
              .select("*")
              .eq("ticket_id", id)
              .order("created_at", { ascending: false })
              .order("id",{ascending:false})
              .limit(history+1)
          : null,
      ]);
      if (n !== version.current) return;
      const nextList=throwOnError(rows) as Ticket[];
      const nextTicket=current ? (throwOnError(current) as Ticket) : null;
      const nextThread=replies ? (throwOnError(replies) as Post[]).reverse() : [];
      setLoadError("");
      setList(nextList);
      setTicket(nextTicket);
      setThread(nextThread);
    } catch {
      if (n === version.current)
        setLoadError("Support records could not load. Refresh to retry.");
    }
  }, [filter, id, limit, history]);
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, id ? 4000 : 12000);
    const sync=()=>void load();
    window.addEventListener("focus",sync);
    return () => {
      version.current++;
      window.removeEventListener("focus",sync);
      clearInterval(timer);
    };
  }, [load]);
  function select(next: string) {
    version.current++;
    const url=new URL(window.location.href);
    if(next)url.searchParams.set("ticket",next);
    else url.searchParams.delete("ticket");
    url.searchParams.delete("transfer");
    window.history.replaceState(window.history.state,"",url);
    setId(next);
    setHistory(50);
    setLoadError("");
    setTicket(null);
    setThread([]);
    setError("");
    setBody("");
    setSubject("");
  }
  async function act(action: string) {
    setError("");
    setBusy(true);
    try {
      const result = throwOnError(
        await supabase().rpc("horizon_ticket", {
          p_action: action,
          p_id: id || null,
          p_subject: subject.trim(),
          p_body: body.trim(),
        }),
      ) as string;
      setBody("");
      setSubject("");
      setFilter("all");
      if (result !== id) select(result);
      else await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save ticket.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="hd-panel hd-panel-pad hd-desk">
      <div className="hd-section-tools">
        <h2>{admin ? "Support queue" : "Support tickets"}</h2>
        {!admin && !locked && (
          <button className="hd-btn" disabled={busy} onClick={() => select("")}>
            New ticket
          </button>
        )}
        <button
          className="hd-filter"
          onClick={() => {
            setError("");
            void load();
          }}
        >
          Refresh
        </button>
      </div>
      <p className="hd-muted">
        {admin?"Only conversations assigned to your desk appear here.":"Your messages go to the admin assigned to your profile."} Never include passwords, codes,
        payment details or ID documents.
      </p>
      {(error||loadError) && <p role="alert">{error||loadError}</p>}
      <div className="hd-ticket-grid">
        <div>
          <label className="hd-field">
            Status
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {["all", "open", "answered", "closed"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {list.slice(0, limit).map((t) => (
            <button
              key={t.id}
              className="hd-ticket"
              disabled={busy}
              aria-pressed={id === t.id}
              onClick={() => {
                if (id !== t.id) select(t.id);
              }}
            >
              <b>{t.subject}</b>
              <small>
                {t.status} · {shortDate(t.updated_at)} · #{t.id.slice(0, 8)}
              </small>
            </button>
          ))}
          {!list.length && <p>No matching tickets.</p>}
          {list.length > limit && (
            <button className="hd-filter" onClick={() => setLimit(limit + 15)}>
              Show more
            </button>
          )}
        </div>
        <div>
          {ticket && (
            <>
              <h3>{ticket.subject}</h3>
              <p className="hd-muted">
                {ticket.status} · #{ticket.id.slice(0, 8)}{" "}
                {admin && " · Customer " + ticket.user_id.slice(0, 8)}
              </p>
              {thread.length>history&&<button className="hd-filter" onClick={()=>setHistory(n=>n+50)}>Earlier messages</button>}
              <div className="hd-thread" ref={log} role="log" aria-label="Support conversation" aria-live="polite">
                {thread.slice(-history).map((p) => (
                  <article key={p.id} className={admin===p.by_staff?"hd-mine":""}>
                    <strong>
                      {admin===p.by_staff?"You":p.by_staff?"Assigned support team":"Customer"}
                    </strong>{" "}
                    · <time dateTime={p.created_at}>{shortDate(p.created_at)} · {new Date(p.created_at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}</time>
                    <p>{p.body}</p>
                  </article>
                ))}
              </div>
              {!locked && (
                <button
                  className="hd-filter"
                  disabled={busy}
                  onClick={() =>
                    act(ticket.status === "closed" ? "reopen" : "close")
                  }
                >
                  {ticket.status === "closed"
                    ? "Reopen ticket"
                    : "Close ticket"}
                </button>
              )}
            </>
          )}
          {admin && !id && <p>Select a ticket to review the conversation.</p>}
          {!locked &&
            ((ticket && ticket.status !== "closed") || (!id && !admin)) && (
              <form
                className="hd-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(id ? "reply" : "create");
                }}
              >
                {!id && (
                  <label className="hd-field">
                    Subject
                    <input
                      required
                      minLength={3}
                      maxLength={120}
                      disabled={busy} value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    />
                  </label>
                )}
                <label className="hd-field">
                  {id ? "Reply" : "How can we help?"}
                  <textarea
                    required
                    rows={4}
                    maxLength={2000}
                    disabled={busy} value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </label>
                <button
                  className="hd-btn"
                  disabled={
                    busy || !body.trim() || (!id && subject.trim().length < 3)
                  }
                >
                  {busy ? "Saving…" : id ? "Send reply" : "Create ticket"}
                </button>
              </form>
            )}
        </div>
      </div>
    </section>
  );
}
