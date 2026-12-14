"use client";
import { useState } from "react";
import { type Account, adjustBalance } from "@/libs/horizon";
import { supabase, throwOnError } from "@/libs/supabase";
import { usd } from "@/components/dashboard/Shell";
export default function BalanceEditor({
  accounts,
  refresh,
}: {
  accounts: Account[];
  refresh: () => Promise<void>;
}) {
  const [id, setId] = useState(""),
    [mode, setMode] = useState("set"),
    [amount, setAmount] = useState(""),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  const account = accounts.find((a) => a.id === id) || accounts[0];
  if (!account) return <p>No approved account yet.</p>;
  const other = account.kind==="checking"?"savings":"checking";
  async function enableLedger(userId:string) {
    if (busy || !window.confirm("Add a "+other+" account with a zero balance for this customer?")) return;
    setBusy(true);
    setNote("");
    try {
      const result=await supabase().rpc("horizon_enable_second_ledger",{p_user:userId});
      if(result.error) throw new Error(result.error.code==="PGRST202"?"Additional accounts are temporarily unavailable.":result.error.message);
      await refresh();
      setNote("Checking and savings are now available.");
    } catch (e) {
      setNote(e instanceof Error?e.message:"Couldn’t enable the second account.");
    } finally {setBusy(false);}
  }
  const old = Number(account.balance),
    value = Number(amount);
  const target =
    mode === "set"
      ? value
      : Math.round((old + (mode === "credit" ? value : -value)) * 100) / 100;
  const valid =
    /^\d+(\.\d{1,2})?$/.test(amount) &&
    target >= 0 &&
    target !== old &&
    Math.abs(target - old) <= 1e6 &&
    reason.trim().length >= 5;
  return (
    <form
      className="hd-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          !valid ||
          busy ||
          !window.confirm(
            account.kind + " balance: " + usd(old) + " → " + usd(target) + "?",
          )
        )
          return;
        setBusy(true);
        setNote("");
        try {
          if (mode === "set")
            throwOnError(
              await supabase().rpc("horizon_set_balance", {
                p_user: account.user_id,
                p_kind: account.kind,
                p_expected: old,
                p_target: target,
                p_reason: reason.trim(),
              }),
            );
          else
            await adjustBalance(
              account.user_id,
              account.kind,
              mode === "credit" ? value : -value,
              reason.trim(),
            );
          setAmount("");
          setReason("");
          setNote("Account balance updated.");
          await refresh();
        } catch (e) {
          setNote(e instanceof Error ? e.message : "Adjustment failed.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {accounts.length===1&&<button type="button" className="hd-btn hd-btn-light" disabled={busy} onClick={()=>void enableLedger(account.user_id)}>
        Enable {other} for transfers between accounts
      </button>}
      <label className="hd-field">
        Account
        <select
          value={account.id}
          onChange={(e) => {
            setId(e.target.value);
            setAmount("");
          }}
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.kind} · {usd(Number(a.balance))}
            </option>
          ))}
        </select>
      </label>
      <label className="hd-field">
        Action
        <select
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            setAmount("");
          }}
        >
          <option value="set">Set balance</option>
          <option value="credit">Credit</option>
          <option value="debit">Debit</option>
        </select>
      </label>
      <label className="hd-field">
        {mode === "set" ? "New balance" : "Amount"} (USD)
        <input
          inputMode="decimal"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      <label className="hd-field">
        Reason visible in activity and notifications
        <input
          required
          maxLength={300}
          minLength={5}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <output>
        {valid
          ? usd(old) + " → " + usd(target)
          : "Enter a valid change and a reason of at least five characters."}
      </output>
      <button disabled={busy || !valid} className="hd-btn">
        Update balance
      </button>
      <span role="status">{note}</span>
    </form>
  );
}
