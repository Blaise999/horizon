"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { Shell, shortDate } from "@/components/dashboard/Shell";
import { useWorkspaceProfile } from "@/components/dashboard/useWorkspaceProfile";
import { supabase, throwOnError } from "@/libs/supabase";
import { markRead, type Notice } from "@/libs/horizon";
const size = 20;
export default function NotificationsPage() {
  const { profile } = useWorkspaceProfile();
  return (
    <Shell
      title="Message center"
      subtitle="Account notices, support replies and request decisions."
    >
      {profile && (
        <Inbox
          key={profile.id}
          id={profile.id}
          admin={profile.role === "admin"}
          locked={!!profile.view_only}
        />
      )}
    </Shell>
  );
}
function Inbox({
  id,
  admin,
  locked,
}: {
  id: string;
  admin: boolean;
  locked: boolean;
}) {
  const [page, setPage] = useState(0),
    [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [unread, setUnread] = useState(false),
    [items, setItems] = useState<Notice[]>([]),
    [total, setTotal] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const version = useRef(0);
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);
  const load = useCallback(async () => {
    const n = ++version.current;
    let request = supabase()
      .from("notifications")
      .select("*", { count: "exact" })
      .eq("user_id", id);
    if (unread) request = request.is("read_at", null);
    const term = query.replace(/[^\p{L}\p{N} -]/gu, " ").trim();
    if (term)
      request = request.or(
        "title.ilike.*" + term + "*,message.ilike.*" + term + "*",
      );
    const result = await request
      .order("created_at", { ascending: false })
      .order("id")
      .range(page * size, (page + 1) * size - 1);
    if (n !== version.current) return;
    if (result.error) {
      setError("Could not load messages.");
      return;
    }
    setItems(result.data || []);
    setTotal(result.count || 0);
    if (page && result.data.length === 0) setPage(page - 1);
  }, [page, query, unread, id]);
  useEffect(() => {
    void load();
    const sync = () => {
      if (!document.hidden) void load();
    };
    const timer = setInterval(sync, 15000);
    window.addEventListener("horizon:inbox-changed", sync);
    return () => {
      version.current++;
      clearInterval(timer);
      window.removeEventListener("horizon:inbox-changed", sync);
    };
  }, [load]);
  async function read(key?: string) {
    if (
      !key &&
      !window.confirm(
        "Mark every message in your inbox as read, including other pages?",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      if (key) await markRead([key]);
      else throwOnError(await supabase().rpc("horizon_mark_all_read"));
      window.dispatchEvent(new Event("horizon:inbox-changed"));
    } catch {
      setError("Unable to update read status.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="hd-panel hd-panel-pad">
      <div className="hd-section-tools">
        <label className="hd-field">
          Search all messages
          <input
            type="search"
            maxLength={100}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <button
          className="hd-filter"
          aria-pressed={unread}
          onClick={() => {
            setPage(0);
            setUnread(!unread);
          }}
        >
          {unread ? "Show all" : "Unread only"}
        </button>
        {!locked && (
          <button className="hd-filter" disabled={busy} onClick={() => read()}>
            Mark all as read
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
      {error && <p role="alert">{error}</p>}
      <p className="hd-muted">{total} matching messages</p>
      {items.map((n) => (
        <article key={n.id} className="hd-list-row">
          <div style={{ overflowWrap: "anywhere" }}>
            <strong>
              {!n.read_at && "● "}
              {n.title}
            </strong>
            <p>{n.message}</p>
            <small>{shortDate(n.created_at)}</small>
            {n.ticket_id && (
              <Link
                className="hd-link"
                href={
                  (admin ? "/Admin" : "/dashboard/support") +
                  "?ticket=" +
                  n.ticket_id
                }
              >
                {" "}
                · View ticket
              </Link>
            )}
          </div>
          {!n.read_at && !locked && (
            <button
              className="hd-filter"
              disabled={busy}
              onClick={() => read(n.id)}
            >
              Mark read
            </button>
          )}
        </article>
      ))}
      <div className="hd-pagination">
        <button
          className="hd-filter"
          disabled={!page}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </button>
        Page {page + 1} of {Math.max(1, Math.ceil(total / size))}
        <button
          className="hd-filter"
          disabled={(page + 1) * size >= total}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
