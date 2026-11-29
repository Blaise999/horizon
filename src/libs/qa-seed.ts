/** Synthetic QA fixtures only. No customer identifiers or database writes. */
export type SeedDirection = "both" | "sent" | "received";
export type SeedAccount = "checking" | "savings";
export type SeedOptions = {
  direction: SeedDirection; count: number; minAmount: number; maxAmount: number;
  from: string; to: string; accountType: SeedAccount;
};
export type SeedRow = {
  id: number; synthetic: true; account_kind: SeedAccount; amount: number;
  currency: "USD"; rail: "card" | "salary" | "internal"; category: string;
  description: string; created_at: string; status: "simulated";
  notification: string;
};
const categories = ["Groceries", "Dining", "Transport", "Shopping", "Subscriptions", "Bills", "Housing", "Travel", "Entertainment", "Health"];
const pick = <T,>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)];
function date(value: string, end = false): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Enter valid start and end dates.");
  const t = Date.parse(value + "T00:00:00.000Z");
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== value) throw new Error("Enter valid start and end dates.");
  return end ? t + 86_399_999 : t;
}
export function generateSeedPreview(options: SeedOptions, random = Math.random, now = Date.now()): SeedRow[] {
  const {direction, count, minAmount, maxAmount, from, to, accountType} = options;
  if (!["both", "sent", "received"].includes(direction)) throw new Error("Invalid direction.");
  if (!["checking", "savings"].includes(accountType)) throw new Error("Invalid account type.");
  if (!Number.isInteger(count) || count < 1 || count > 2000) throw new Error("Count must be between 1 and 2,000.");
  const low = Math.round(minAmount * 100), high = Math.round(maxAmount * 100);
  if (!Number.isFinite(minAmount) || !Number.isFinite(maxAmount) || low < 1 || minAmount > maxAmount || high > 100_000_000 || Math.abs(minAmount*100-low)>1e-6 || Math.abs(maxAmount*100-high)>1e-6) throw new Error("Enter an amount range from $0.01 to $1,000,000 with at most two decimals.");
  const start = date(from), end = Math.min(date(to,true),now);
  if (from > to || start > end || date(to)>now) throw new Error("Choose an ordered date range ending no later than today (UTC).");
  return Array.from({length:count}, (_,index):SeedRow => {
    // Ridgeford's mixed direction ratio and credit subtype ratio.
    const debit = direction === "sent" || (direction === "both" && random() < 0.78);
    const cents = low + Math.floor(random() * (high-low+1));
    const timestamp = new Date(start + Math.floor(random()*(end-start+1))).toISOString();
    const salary = !debit && random() < 0.25;
    const category = debit ? pick(categories,random) : salary ? "Salary" : "Transfer";
    const rail = debit ? "card" : salary ? "salary" : "internal";
    const description = debit ? `TEST · Sample ${category.toLowerCase()} purchase` : salary ? "TEST · Sample payroll" : "TEST · Sample incoming transfer";
    const amount = (debit ? -cents : cents)/100;
    return {id:index+1,synthetic:true,account_kind:accountType,amount,currency:"USD",rail,category,description,created_at:timestamp,status:"simulated",notification:`TEST ONLY · Simulated ${debit ? "debit" : "credit"} of $${(cents/100).toFixed(2)} · ${category}`};
  }).sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id-b.id);
}
export function summarizeSeedPreview(rows: SeedRow[]) {
  let credits=0,debits=0;
  for(const row of rows) { const cents=Math.round(row.amount*100); if(cents>0) credits+=cents; else debits-=cents; }
  return {credits:credits/100,debits:debits/100,net:(credits-debits)/100};
}
