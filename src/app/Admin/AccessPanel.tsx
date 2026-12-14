"use client";
import { useState } from "react";
import { supabase } from "@/libs/supabase";
import type { Profile } from "@/libs/horizon";
export function AccessPanel({
  profile,
  refresh,
}: {
  profile: Profile;
  refresh: () => Promise<void>;
}) {
  const [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  const [publicReason, setPublic] = useState("Account review in progress");
  const action = profile.view_only ? "Restore access" : "Make view-only";
  async function run(email: boolean, retry = false) {
    if (
      !window.confirm(
        (retry
          ? "Retry status email"
          : email
            ? "Send an unread-message reminder"
            : action) +
          " · " +
          profile.email +
          "?",
      )
    )
      return;
    setBusy(true);
    setNote("");
    try {
      const client = supabase();
      if (email) {
        const token = (await client.auth.getSession()).data.session
          ?.access_token;
        if (!token) throw Error("Sign in again.");
        const r = await fetch("/api/admin/reminder", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ id: profile.id }),
        });
        if (!r.ok) throw Error((await r.json()).error);
        setNote("Email accepted by the provider.");
      } else {
        const token = (await client.auth.getSession()).data.session
          ?.access_token;
        if (!token) throw Error("Sign in again.");
        const r = await fetch("/api/admin/access", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: profile.id,
            enabled: retry ? profile.view_only : !profile.view_only,
            reason: reason.trim(),
            customerReason: publicReason,
            retry: retry ? profile.access_event : null,
          }),
        });
        const result = await r.json();
        if (!r.ok) throw Error(result.error);
        setNote(
          result.accepted
            ? "Access saved. Email accepted by provider."
            : "Access saved. Email not confirmed. Retry the status email.",
        );
        setReason("");
      }
      await refresh();
    } catch (e) {
      setNote(
        e instanceof Error ? e.message : "Unable to complete the request.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="hd-access">
      <strong>
        Workspace access ·{" "}
        {profile.view_only === undefined
          ? "Migration required"
          : profile.view_only
            ? "View only"
            : "Standard"}
      </strong>
      {profile.view_only ? (
        <p>{profile.access_reason}</p>
      ) : (
        <label className="hd-field">
          Reason shown on screen and emailed
          <select
            value={publicReason}
            onChange={(e) => setPublic(e.target.value)}
          >
            {[
              "Account review in progress",
              "Unusual sign-in activity",
              "Profile information needs review",
              "Access paused at your request",
              "Transfer activity under review",
            ].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      )}
      {profile.access_event && (
        <button
          className="hd-filter"
          disabled={busy}
          onClick={() => run(false, true)}
        >
          Retry latest access email
        </button>
      )}
      <label className="hd-field">
        Private audit note
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
        />
      </label>
      <button
        className="hd-btn"
        disabled={
          busy || profile.view_only === undefined || reason.trim().length < 5
        }
        onClick={() => run(false)}
      >
        {action}
      </button>
      <button className="hd-filter" disabled={busy} onClick={() => run(true)}>
        Email unread-message reminder
      </button>
      <small>Verified address only · One reminder per hour</small>
      <span role="status">{note}</span>
    </section>
  );
}
