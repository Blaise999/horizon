"use client";
import { useEffect, useSyncExternalStore } from "react";
import { currentProfile, type Profile } from "@/libs/horizon";
import { supabase } from "@/libs/supabase";

type State = { profile: Profile | null; error: string };
const initial: State = { profile: null, error: "" };
let state = initial;
let checkedAt = 0;
let version = 0;
let pending: Promise<void> | null = null;
let initialized = false;
let authIdentity: string | null | undefined;
const listeners = new Set<() => void>();
const publish = (value: State) => { state = value; listeners.forEach(fn => fn()); };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => state;
const serverSnapshot = () => initial;
function clear() { version++; checkedAt = 0; pending = null; publish(initial); }
function initialize() {
  if (initialized) return;
  const auth = supabase().auth;
  initialized = true;
  auth.onAuthStateChange((event, session) => {
    // Never await Auth calls inside the callback. Reset on identity/session changes.
    const previous = authIdentity;
    authIdentity = session?.user.id ?? null;
    if (!session) {
      clear();
      publish({ profile: null, error: "Please sign in to continue." });
    } else if ((previous !== undefined && previous !== authIdentity) || (state.profile && state.profile.id !== authIdentity) || event === "USER_UPDATED") {
      clear();
      if (listeners.size) setTimeout(() => void refreshWorkspaceProfile(), 0);
    }
  });
}
export function refreshWorkspaceProfile(force = false): Promise<void> {
  try { initialize(); } catch (e) {
    publish({profile:null,error:e instanceof Error ? e.message : "Unable to initialize account access."});
    return Promise.resolve();
  }
  if (pending) return pending;
  if (!force && state.profile && Date.now() - checkedAt < 15000) return Promise.resolve();
  const requestVersion = ++version;
  pending = currentProfile().then(profile => {
    if (requestVersion !== version) return;
    checkedAt = Date.now(); publish({ profile, error: "" });
  }).catch(e => {
    if (requestVersion === version) publish({ profile: null, error: e instanceof Error ? e.message : "Unable to verify account access." });
  }).finally(() => { if (requestVersion === version) pending = null; });
  return pending;
}
export function useWorkspaceProfile() {
  const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  useEffect(() => {
    void refreshWorkspaceProfile();
    const focus = () => { void refreshWorkspaceProfile(true); };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, []);
  return value;
}
