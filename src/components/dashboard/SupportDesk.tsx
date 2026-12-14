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
              .limit(250)
          : null,
      ]);
      if (n !== version.current) return;
      setList(throwOnError(rows) as Ticket[]);
      setTicket(current ? (throwOnError(current) as Ticket) : null);
      setThread(replies ? (throwOnError(replies) as Post[]).reverse() : []);
    } catch {
      if (n === version.current)
        setError("Support records could not load. Refresh to retry.");
    }
  }, [filter, id, limit]);
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 15000);
    return () => {
      version.current++;
      clearInterval(timer);
    };
  }, [load]);
  function select(next: string) {
    version.current++;
    setId(next);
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
      if (result !== id) setId(result);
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
        Use this thread for workspace questions. Never include passwords, codes,
        payment details or ID documents.
      </p>
      {error && <p role="alert">{error}</p>}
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
              <div className="hd-thread">
                {thread.map((p) => (
                  <article key={p.id}>
                    <strong>
                      {p.by_staff ? "Horizon support" : "Customer"}
                    </strong>{" "}
                    · {shortDate(p.created_at)}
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
                      value={subject}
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
                    value={body}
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
