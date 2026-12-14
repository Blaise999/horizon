"use client";
import { supabase, throwOnError } from "./supabase";
import type { TransferDraft } from "./transfer-engine";

export type Profile = {
  id: string; email: string; date_of_birth?: string; first_name: string; last_name: string; phone: string;
  application_status: "pending" | "approved" | "rejected"; requested_product: "checking" | "savings";
  view_only?: boolean; access_reason?:string|null;access_event?:string|null; role: "user" | "admin"; avatar_url: string | null; onboarding_complete: boolean;
  preferences: Record<string, unknown>; created_at: string;
};
export type Account = { id: string; user_id: string; kind: "checking" | "savings"; balance: number; currency: "USD" };
export type Transfer = {
  id: string; user_id: string; rail: string; beneficiary: string; amount: number;
  from_account: string; note: string; details: Record<string, unknown>;
  status: "pending" | "approved" | "rejected"; created_at: string; reviewed_at: string | null;
};
export type Transaction = {
  id: string; user_id: string; account_kind: string; amount: number;
  description: string; category: string; incoming_transfer_id?: string|null; transfer_id: string | null; created_at: string;
  status: "pending" | "posted" | "rejected"; posted_at: string | null;
};
export type Notice = {transfer_id?:string|null; ticket_id?:string|null; id: string; title: string; message: string; read_at: string | null; created_at: string };

export async function currentProfile(): Promise<Profile> {
  const client = supabase();
  const { data: authState } = await client.auth.getSession();
  const token = authState.session?.access_token;
  if (!token) throw new Error("Please sign in to continue.");
  let verified = false;
  try { const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))); verified = payload.horizon_verified === true && payload.role === "authenticated"; } catch { /* invalid session */ }
  if (!verified) throw new Error("Complete email verification to continue.");
  const { data: session, error: sessionErr } = await client.auth.getUser();
  if (sessionErr || !session.user) throw new Error("Please sign in to continue.");
  const profile = throwOnError(await client.from("profiles").select("*").eq("id", session.user.id).single());
  const birth = session.user.user_metadata?.date_of_birth;
  return {
    ...(profile as Profile),
    email: session.user.email || (profile as Profile).email,
    date_of_birth: typeof birth === "string" ? birth : "",
  };
}
export function profileDestination(profile: Profile) {
  return profile.role === "admin" ? "/Admin" : profile.view_only || profile.application_status !== "approved" || profile.onboarding_complete ? "/dashboard/dashboard" : "/dashboard/onboarding";
}
export async function signOut() { throwOnError(await supabase().auth.signOut()); }
export async function sendResetLink(email: string) {
  const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/dashboard/forgotpassword` : undefined;
  throwOnError(await supabase().auth.resetPasswordForEmail(email, { redirectTo }));
}
export async function setNewPassword(password: string) {
  throwOnError(await supabase().auth.updateUser({ password }));
}
export async function updateProfile(fields: Partial<Pick<Profile, "first_name" | "last_name" | "phone" | "avatar_url" | "preferences" | "onboarding_complete">>) {
  const who = await currentProfile();
  const result = await supabase().from("profiles").update(fields).eq("id", who.id).select().single();
  return throwOnError(result) as Profile;
}
export async function getCustomerData() {
  const profile = await currentProfile();
  const client = supabase();
  const [accounts, transactions, transfers, notifications] = await Promise.all([
    client.from("accounts").select("*").eq("user_id", profile.id).order("kind"),
    client.from("transactions").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(120),
    client.from("transfers").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(100),
    client.from("notifications").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(40),
  ]);
  return {
    profile,
    accounts: throwOnError(accounts) as Account[],
    transactions: throwOnError(transactions) as Transaction[],
    transfers: throwOnError(transfers) as Transfer[],
    notifications: throwOnError(notifications) as Notice[],
  };
}
export type CustomerData = Awaited<ReturnType<typeof getCustomerData>>;
export async function reviewApplication(id: string, decision: "approved" | "rejected") {
  throwOnError(await supabase().rpc("horizon_review_application", {p_id:id, p_decision:decision}));
}
export async function sendTransferCode(draft: TransferDraft) {
  const {data:{session}} = await supabase().auth.getSession();
  if (!session) throw new Error("Please sign in.");
  const response = await fetch("/api/transfer-code", {method:"POST", headers:{
    "Content-Type":"application/json", Authorization:"Bearer "+session.access_token
  }, body:JSON.stringify(draft)});
  if (!response.ok) throw new Error((await response.json()).error || "Verification email unavailable.");
}
export async function confirmTransfer(code:string) {
  const id = throwOnError(await supabase().rpc("horizon_confirm_transfer",{p_code:code}));
  if (!id) throw new Error("The code is incorrect or expired. Request a new code if needed.");
  return id as string;
}
export async function markRead(ids: string[]) {
  if (!ids.length) return;
  const profile = await currentProfile();
  throwOnError(await supabase().from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids).eq("user_id",profile.id));
}

export async function getAdminData() {
  const me = await currentProfile();
  if (me.role !== "admin") throw new Error("This account does not have admin access.");
  const client = supabase();
  const [profiles, accounts, transfers, transactions, audit] = await Promise.all([
    client.from("profiles").select("*").order("created_at",{ ascending:false }).limit(500),
    client.from("accounts").select("*").limit(1000),
    client.from("transfers").select("*").order("created_at",{ ascending:false }).limit(500),
    client.from("transactions").select("*").order("created_at",{ ascending:false }).limit(500),
    client.from("admin_audit").select("*").order("created_at",{ ascending:false }).limit(100),
  ]);
  const transferRows=throwOnError(transfers) as Transfer[];
  const focused = typeof window==="undefined" ? null : new URLSearchParams(window.location.search).get("transfer");
  if(focused && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(focused) && !transferRows.some(t=>t.id===focused)){
    const extra=await client.from("transfers").select("*").eq("id",focused).maybeSingle();
    if(extra.data) transferRows.push(extra.data as Transfer);
  }
  return {
    me,
    profiles: throwOnError(profiles) as Profile[],
    accounts: throwOnError(accounts) as Account[],
    transfers: transferRows,
    transactions: throwOnError(transactions) as Transaction[],
    audit: throwOnError(audit) as { id:string; admin_id:string; action:string; target_id:string | null; details: Record<string,unknown>;created_at:string }[],
  };
}
export type AdminData = Awaited<ReturnType<typeof getAdminData>>;
export async function reviewTransfer(id:string, action:"approve"|"reject") {
  throwOnError(await supabase().rpc("horizon_review_transfer", { p_transfer_id:id, p_action:action }));
}
export async function adjustBalance(userId:string, account:"checking"|"savings", delta:number, reason:string) {
  throwOnError(await supabase().rpc("horizon_adjust_balance", { p_user_id:userId, p_account:account, p_delta:delta, p_reason:reason }));
}
export async function sendNotice(title:string, message:string, userId?: string) {
  return throwOnError(await supabase().rpc("horizon_send_notice", { p_title:title, p_message:message, p_user_id:userId || null })) as number;
}

export type LedgerPage = { rows: Transaction[]; total: number };
export async function getLedgerPage(page:number, account:"all"|"checking"|"savings"="all"):Promise<LedgerPage> {
  const profile=await currentProfile();
  const size=25;
  if(!Number.isInteger(page)||page<0||page>10000)throw new Error("Invalid page.");
  let query=supabase().from("transactions").select("*",{count:"exact"}).eq("user_id",profile.id);
  if(account!=="all")query=query.eq("account_kind",account);
  const result=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*size,page*size+size-1);
  return {rows:throwOnError(result) as Transaction[],total:result.count??0};
}
export type SandboxCase = {id:string; owner_id:string; run_id:string; scenario:string; direction:"incoming"|"outgoing"; rail:"crypto"|"internal"; state:"pending"|"approved"|"rejected"; amount:number; created_at:string};
export async function listSandboxCases():Promise<SandboxCase[]> {
  const me=await currentProfile();if(me.role!=="admin")throw new Error("Admin access required.");
  return throwOnError(await supabase().from("horizon_qa_cases").select("*").eq("owner_id",me.id).order("created_at",{ascending:false}).order("scenario").limit(60)) as SandboxCase[];
}
export async function seedSandboxCases():Promise<void> {
  const me=await currentProfile();if(me.role!=="admin")throw new Error("Admin access required.");
  throwOnError(await supabase().rpc("horizon_seed_qa_cases"));
}

export async function getTransferRecord(id:string):Promise<Transfer> {
  const profile=await currentProfile();
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw new Error("Request not found.");
  const result=await supabase().from("transfers").select("*").eq("id",id).eq("user_id",profile.id).maybeSingle();
  if(result.error||!result.data)throw new Error("Request not found or unavailable.");
  return result.data as Transfer;
}
