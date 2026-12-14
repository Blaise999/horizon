"use client";
import { useState } from "react";
import { supabase, throwOnError } from "@/libs/supabase";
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
  const action = profile.view_only ? "Restore access" : "Make view-only";
  async function run(email: boolean) {
    if (
      !window.confirm(
        (email ? "Send an unread-message reminder" : action) +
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
        throwOnError(
          await client.rpc("horizon_set_view_only", {
            p_user: profile.id,
            p_enabled: !profile.view_only,
            p_reason: reason.trim(),
          }),
        );
        setNote("Access updated.");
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
      <label className="hd-field">
        Audit reason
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
