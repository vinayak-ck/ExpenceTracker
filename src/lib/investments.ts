import type { SupabaseClient } from "@supabase/supabase-js";

export const ASSET_TYPES = [
  { value: "mutual_fund", label: "Mutual fund" },
  { value: "stock", label: "Stocks" },
  { value: "gold", label: "Gold" },
  { value: "bond", label: "Bonds" },
  { value: "fd", label: "Fixed deposit" },
  { value: "epf", label: "EPF" },
  { value: "ppf", label: "PPF" },
  { value: "nps", label: "NPS" },
  { value: "other", label: "Other" },
];

export const assetLabel = (v: string) =>
  ASSET_TYPES.find((a) => a.value === v)?.label ?? "Other";

export type Inv = {
  id: string;
  name: string;
  asset_type: string;
  monthly_amount: number | string;
  sip_day: number;
  active: boolean;
  last_run_month: string | null;
  wallet_id: string | null;
  scheme_code: string | null;
  units: number | string;
  wallets: { name: string } | null;
};

export type Entry = {
  id: string;
  investment_id: string;
  amount: number | string;
  entry_date: string;
  kind: string;
  cost_removed: number | string | null;
};
type Val = {
  investment_id: string;
  value_date: string;
  current_value: number | string;
  nav?: number | string | null;
  nav_date?: string | null;
  updated_at?: string | null;
};

export type InvRow = {
  inv: Inv;
  invested: number; // cost still invested
  value: number; // current value of what is left
  hasValue: boolean;
  gain: number; // unrealized profit/loss
  gainPct: number;
  realized: number; // profit/loss already booked by withdrawals
  costRemoved: number;
  entries: Entry[];
  lastUpdate: { nav: number | null; navDate: string | null; updatedAt: string | null } | null;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

// money put in counts +, cost removed by a withdrawal counts -
const costOf = (e: Entry) =>
  e.kind === "withdraw" ? -Number(e.cost_removed ?? 0) : Number(e.amount);
// cash view: money in +, money taken out -
const cashOf = (e: Entry) =>
  e.kind === "withdraw" ? -Number(e.amount) : Number(e.amount);

export async function loadInvestmentSummary(supabase: SupabaseClient, asOf: string) {
  const [{ data: invRaw }, { data: entriesRaw }, { data: valsRaw }] = await Promise.all([
    supabase
      .from("investments")
      .select(
        "id, name, asset_type, monthly_amount, sip_day, active, last_run_month, wallet_id, scheme_code, units, wallets(name)"
      )
      .order("created_at"),
    supabase
      .from("investment_entries")
      .select("id, investment_id, amount, entry_date, kind, cost_removed"),
    supabase
      .from("investment_values")
            .select("investment_id, value_date, current_value, nav, nav_date, updated_at")
      .order("value_date", { ascending: true }),
  ]);

  const investments = (invRaw ?? []) as unknown as Inv[];
  const entries = (entriesRaw ?? []) as Entry[];
  const vals = (valsRaw ?? []) as Val[];

  // value on a date = last saved value + net money added after that value was saved
  function valueOn(invId: string, date: string) {
    const mine = entries.filter((e) => e.investment_id === invId && e.entry_date <= date);
    const invested = Math.max(0, r2(mine.reduce((s, e) => s + costOf(e), 0)));
    const snaps = vals.filter((v) => v.investment_id === invId && v.value_date <= date);
    const last = snaps[snaps.length - 1];
    if (!last) return { invested, value: invested };
    const added = mine
      .filter((e) => e.entry_date > last.value_date)
      .reduce((s, e) => s + cashOf(e), 0);
    return { invested, value: Math.max(0, r2(Number(last.current_value) + added)) };
  }

  const rows: InvRow[] = investments.map((i) => {
    const { invested, value } = valueOn(i.id, asOf);
    const hasValue = vals.some((v) => v.investment_id === i.id && v.value_date <= asOf);
    const gain = r2(value - invested);
    const snaps = vals.filter((v) => v.investment_id === i.id && v.value_date <= asOf);
    const lastSnap = snaps[snaps.length - 1];
    const lastUpdate = lastSnap
      ? {
          nav: lastSnap.nav != null ? Number(lastSnap.nav) : null,
          navDate: lastSnap.nav_date ?? null,
          updatedAt: lastSnap.updated_at ?? null,
        }
      : null;
    const wd = entries.filter(
      (e) => e.investment_id === i.id && e.kind === "withdraw" && e.entry_date <= asOf
    );
    const costRemoved = r2(wd.reduce((s, e) => s + Number(e.cost_removed ?? 0), 0));
    const realized = r2(wd.reduce((s, e) => s + Number(e.amount), 0) - costRemoved);
    return {
      inv: i,
      invested,
      value,
      hasValue,
      gain,
      gainPct: invested > 0.005 ? (gain / invested) * 100 : 0,
      realized,
      costRemoved,
      entries: entries
        .filter((e) => e.investment_id === i.id)
        .sort((a, b) => (a.entry_date < b.entry_date ? 1 : -1)),
      lastUpdate,
    };
  });

  const totalInvested = rows.reduce((s, r) => s + r.invested, 0);
  const totalValue = rows.reduce((s, r) => s + r.value, 0);
  const totalGain = totalValue - totalInvested;
  const totalPct = totalInvested > 0.005 ? (totalGain / totalInvested) * 100 : 0;
  const totalRealized = rows.reduce((s, r) => s + r.realized, 0);
  const totalCostRemoved = rows.reduce((s, r) => s + r.costRemoved, 0);

  const dateSet = new Set<string>([asOf]);
  entries.forEach((e) => e.entry_date <= asOf && dateSet.add(e.entry_date));
  vals.forEach((v) => v.value_date <= asOf && dateSet.add(v.value_date));
  const dates = Array.from(dateSet).sort();

  const series = dates.map((d) => {
    let invested = 0;
    let value = 0;
    for (const i of investments) {
      const r = valueOn(i.id, d);
      invested += r.invested;
      value += r.value;
    }
    return { date: d, invested, value };
  });

  const funds = rows
    .filter((r) => r.invested > 0.5 || r.value > 0.5)
    .map((r) => ({
      name: r.inv.name.length > 14 ? r.inv.name.slice(0, 14) + "…" : r.inv.name,
      invested: Math.round(r.invested),
      current: Math.round(r.value),
    }));

  const typeMap = new Map<string, number>();
  for (const r of rows) {
    const label = assetLabel(r.inv.asset_type);
    typeMap.set(label, (typeMap.get(label) ?? 0) + r.value);
  }
  const byType = Array.from(typeMap, ([name, value]) => ({
    name,
    value: Math.round(value),
  })).filter((x) => x.value > 0);

  return {
    investments,
    rows,
    totalInvested,
    totalValue,
    totalGain,
    totalPct,
    totalRealized,
    totalCostRemoved,
    series,
    funds,
    byType,
  };
}