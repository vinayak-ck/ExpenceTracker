import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { assetLabel, loadInvestmentSummary } from "@/lib/investments";
import ReportView from "./ReportView";

type Txn = {
  id: string;
  type: string;
  amount: number | string;
  note: string | null;
  txn_date: string;
  wallets: { name: string } | null;
  categories: { name: string } | null;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;

function ymd(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const sp = await searchParams;

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [y, m] = today.split("-").map(Number);
  const todayMs = Date.parse(today);

  let from = sp.from && DATE_RE.test(sp.from) ? sp.from : `${today.slice(0, 7)}-01`;
  let to = sp.to && DATE_RE.test(sp.to) ? sp.to : today;
  if (from > to) [from, to] = [to, from];

  const presets = [
    { label: "Today", from: today, to: today },
    { label: "Last 7 days", from: ymd(todayMs - 6 * DAY), to: today },
    { label: "This month", from: `${today.slice(0, 7)}-01`, to: today },
    {
      label: "Last month",
      from: ymd(Date.UTC(y, m - 2, 1)),
      to: ymd(Date.UTC(y, m - 1, 0)),
    },
    { label: "This year", from: `${y}-01-01`, to: today },
  ];

  const supabase = await createClient();
  const [{ data }, inv] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, type, amount, note, txn_date, wallets(name), categories(name)")
      .gte("txn_date", from)
      .lte("txn_date", to)
      .order("txn_date", { ascending: false })
      .limit(1000),
    loadInvestmentSummary(supabase, to),
  ]);

  const txns = (data ?? []) as unknown as Txn[];

  let income = 0;
  let expense = 0;
  const expCat = new Map<string, number>();
  const incCat = new Map<string, number>();
  for (const t of txns) {
    const amt = Number(t.amount);
    const name = t.categories?.name ?? "Uncategorised";
    if (t.type === "income") {
      income += amt;
      incCat.set(name, (incCat.get(name) ?? 0) + amt);
    } else {
      expense += amt;
      expCat.set(name, (expCat.get(name) ?? 0) + amt);
    }
  }

  // bar chart: by day if range <= 31 days, otherwise by month
  const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
  const buckets = new Map<string, { label: string; income: number; expense: number }>();

  if (days <= 31) {
    for (let i = 0; i < days; i++) {
      const d = ymd(Date.parse(from) + i * DAY);
      buckets.set(d, { label: d.slice(8), income: 0, expense: 0 });
    }
  } else {
    const start = new Date(from + "T00:00:00Z");
    const end = new Date(to + "T00:00:00Z");
    const cur = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
    while (cur <= end) {
      const key = cur.toISOString().slice(0, 7);
      const label =
        cur.toLocaleString("en-US", { month: "short", timeZone: "UTC" }) +
        " " +
        String(cur.getUTCFullYear()).slice(2);
      buckets.set(key, { label, income: 0, expense: 0 });
      cur.setUTCMonth(cur.getUTCMonth() + 1);
    }
  }

  for (const t of txns) {
    const key = days <= 31 ? t.txn_date : t.txn_date.slice(0, 7);
    const b = buckets.get(key);
    if (!b) continue;
    if (t.type === "income") b.income += Number(t.amount);
    else b.expense += Number(t.amount);
  }

  const toList = (mp: Map<string, number>) =>
    Array.from(mp, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  const rows = txns.map((t) => ({
    id: t.id,
    date: t.txn_date,
    type: t.type,
    amount: Number(t.amount),
    category: t.categories?.name ?? "Uncategorised",
    wallet: t.wallets?.name ?? "-",
    note: t.note ?? "",
  }));

  const invRows = inv.rows
    .filter((r) => r.invested > 0.5 || r.value > 0.5 || r.realized !== 0)
    .map((r) => {
      const total = r.gain + r.realized;
      const base = r.invested + r.costRemoved;
      return {
        id: r.inv.id,
        name: r.inv.name,
        type: assetLabel(r.inv.asset_type),
        invested: r.invested,
        value: r.value,
        gain: total,
        gainPct: base > 0 ? (total / base) * 100 : 0,
      };
    });
  const totalAll = inv.totalGain + inv.totalRealized;
  const baseAll = inv.totalInvested + inv.totalCostRemoved;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reports</h1>

      <div className="bg-white rounded-2xl shadow p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <Link
              key={p.label}
              href={`/dashboard/reports?from=${p.from}&to=${p.to}`}
              className="border rounded-full px-3 py-1 text-sm hover:bg-gray-100"
            >
              {p.label}
            </Link>
          ))}
        </div>

        <form method="get" className="flex flex-wrap items-end gap-2">
          <label className="text-sm">
            From
            <input
              type="date"
              name="from"
              defaultValue={from}
              className="block border rounded-lg px-3 py-2"
            />
          </label>
          <label className="text-sm">
            To
            <input
              type="date"
              name="to"
              defaultValue={to}
              className="block border rounded-lg px-3 py-2"
            />
          </label>
          <button className="bg-black text-white rounded-lg px-4 py-2">Apply</button>
        </form>
      </div>

      <ReportView
        from={from}
        to={to}
        income={income}
        expense={expense}
        bars={Array.from(buckets.values())}
        expenseCats={toList(expCat)}
        incomeCats={toList(incCat)}
        rows={rows}
        invTotals={{
          invested: inv.totalInvested,
          value: inv.totalValue,
          gain: totalAll,
          pct: baseAll > 0 ? (totalAll / baseAll) * 100 : 0,
        }}
        invSeries={inv.series}
        invByType={inv.byType}
        invRows={invRows}
      />
    </div>
  );
}