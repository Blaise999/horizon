"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, UserRound } from "lucide-react";
import { AuthFrame } from "@/components/dashboard/AuthFrame";
import { currentProfile, profileDestination, updateProfile, type Profile } from "@/libs/horizon";

export default function Onboarding() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    currentProfile().then((result) => {
      if (!active) return;
      if (result.role === "admin" || result.onboarding_complete) {
        router.replace(profileDestination(result));
        return;
      }
      setFirst(result.first_name || "");
      setLast(result.last_name || "");
      setPhone(result.phone || "");
      setProfile(result);
    }).catch(() => {
      if (active) setError("Sign in to complete your profile.");
    });
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !profile) return;
    if (![first, last].every((name) => /\p{L}/u.test(name) && !/[\p{Cc}<>]/u.test(name))) {
      setError("Enter your first and last names.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const updated = await updateProfile({
        first_name: first.trim(),
        last_name: last.trim(),
        phone: phone.trim(),
        onboarding_complete: true,
      });
      router.replace(profileDestination(updated));
    } catch {
      setError("We could not save your profile. Please try again.");
      setBusy(false);
    }
  }

  return (
    <AuthFrame>
      <div className="hd-eyebrow"><UserRound size={16} aria-hidden="true" /> PROFILE SETUP</div>
      <h2>Complete your Horizon profile</h2>
      <p>Review your contact details before opening your dashboard.</p>
      {error && <div role="alert" className="hd-alert hd-alert-error">{error}</div>}
      {!profile && (error ? <Link className="hd-btn" href="/login">Sign in</Link> : <p role="status">Loading your profile…</p>)}
      {profile && (
        <form onSubmit={submit} className="hd-form">
          <div className="hd-two">
            <label className="hd-field">First name
              <input autoComplete="given-name" required maxLength={100} value={first} onChange={(event) => setFirst(event.target.value)} disabled={busy} />
            </label>
            <label className="hd-field">Last name
              <input autoComplete="family-name" required maxLength={100} value={last} onChange={(event) => setLast(event.target.value)} disabled={busy} />
            </label>
          </div>
          <label className="hd-field">Verified email
            <input type="email" value={profile.email} readOnly />
          </label>
          <label className="hd-field">Phone number (optional)
            <input type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} disabled={busy} />
          </label>
          <dl className="hd-alert">
            <dt><strong>Profile reference</strong></dt>
            <dd style={{ margin: 0, overflowWrap: "anywhere" }}><code>HZ-{profile.id.toUpperCase()}</code></dd>
          </dl>
          <p>Profile setup saves your contact details. Deposit accounts and payment routing details come from the institution providing those services.</p>
          <button disabled={busy} type="submit" className="hd-btn">
            {busy ? "Saving…" : "Save profile and continue"} <ArrowRight size={16} aria-hidden="true" />
          </button>
        </form>
      )}
    </AuthFrame>
  );
}
