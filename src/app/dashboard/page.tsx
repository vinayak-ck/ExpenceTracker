import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import { loadInvestmentSummary } from "@/lib/investments";
import Charts from "./Charts";
import { InvestmentLine, AllocationPie } from "./investments/GrowthCharts";

type TotalRow = { bucket: string; income: number | string; expense: number | string };
type CatRow = { name: string; total: number | string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const RANGES = [
  { key: "1m", label: "This month" },
  { key: "3m", label: "3 months" },
  { key: "6m", label: "6 months" },
  { key: "12m", label: "12 months" },
  { key: "ytd", label: "This year" },
  { key: "all", label: "All time" },
];

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [y, m] = today.split("-").map(Number);
  const monthStart = (back: number) => ymd(Date.UTC(y, m - 1 - back, 1));

  // ---- which range is selected ----
  const isCustom = !!(sp.from && sp.to && DATE_RE.test(sp.from) && DATE_RE.test(sp.to));
  let rangeKey = RANGES.some((r) => r.key === sp.range) ? (sp.range as string) : "6m";
  let from = "";
  let to = today;
  let rangeLabel = "";

  if (isCustom) {
    from = sp.from as string;
    to = sp.to as string;
    if (from > to) [from, to] = [to, from];
    rangeKey = "custom";
    rangeLabel = `${from} to ${to}`;
  } else {
    if (rangeKey === "1m") from = monthStart(0);
    else if (rangeKey === "3m") from = monthStart(2);
    else if (rangeKey === "6m") from = monthStart(5);
    else if (rangeKey === "12m") from = monthStart(11);
    else if (rangeKey === "ytd") from = `${y}-01-01`;
    else {
      const { data: first } = await supabase
        .from("transactions")
        .select("txn_date")
        .order("txn_date", { ascending: true })
        .limit(1);
      from = first?.[0]?.txn_date ?? monthStart(0);
    }
    rangeLabel = RANGES.find((r) => r.key === rangeKey)?.label ?? "";
  }

  // ---- how to group the bars: by day, month or year ----
  const startD = new Date(from + "T00:00:00Z");
  const endD = new Date(to + "T00:00:00Z");
  const days = Math.round((endD.getTime() - startD.getTime()) / DAY) + 1;
  const monthSpan =
    (endD.getUTCFullYear() - startD.getUTCFullYear()) * 12 +
    endD.getUTCMonth() -
    startD.getUTCMonth() +
    1;
  const bucket = days <= 31 ? "day" : monthSpan <= 36 ? "month" : "year";

  const buckets = new Map<string, { label: string; income: number; expense: number }>();
  if (bucket === "day") {
    for (let i = 0; i < days; i++) {
      const d = ymd(startD.getTime() + i * DAY);
      buckets.set(d, { label: d.slice(8), income: 0, expense: 0 });
    }
  } else if (bucket === "month") {
    const cur = new Date(Date.UTC(startD.getUTCFullYear(), startD.getUTCMonth(), 1));
    while (cur <= endD) {
      const key = cur.toISOString().slice(0, 7);
      const label =
        MONTHS[cur.getUTCMonth()] +
        (monthSpan > 12 ? " " + String(cur.getUTCFullYear()).slice(2) : "");
      buckets.set(key, { label, income: 0, expense: 0 });
      cur.setUTCMonth(cur.getUTCMonth() + 1);
    }
  } else {
    for (let yr = startD.getUTCFullYear(); yr <= endD.getUTCFullYear(); yr++) {
      buckets.set(String(yr), { label: String(yr), income: 0, expense: 0 });
    }
  }

  const [{ data: wallets }, { data: totals }, { data: cats }, { data: loans }, inv] =
    await Promise.all([
      supabase.from("wallets").select("*").order("created_at"),
      supabase.rpc("range_totals", { p_from: from, p_to: to, p_bucket: bucket }),
      supabase.rpc("expense_by_category", { p_from: from, p_to: to }),
      supabase.from("loans").select("direction, amount").eq("status", "open"),
      loadInvestmentSummary(supabase, today),
    ]);

  for (const r of (totals ?? []) as TotalRow[]) {
    const b = buckets.get(r.bucket);
    if (b) {
      b.income = Number(r.income);
      b.expense = Number(r.expense);
    }
  }
  const bars = Array.from(buckets.values());
  const rangeIncome = bars.reduce((s, b) => s + b.income, 0);
  const rangeExpense = bars.reduce((s, b) => s + b.expense, 0);
  const categories = ((cats ?? []) as CatRow[]).map((c) => ({
    name: c.name,
    value: Number(c.total),
  }));

  const total = (wallets ?? []).reduce((s, w) => s + Number(w.balance), 0);
  const toReceive = (loans ?? [])
    .filter((l) => l.direction === "lent")
    .reduce((s, l) => s + Number(l.amount), 0);
  const toPay = (loans ?? [])
    .filter((l) => l.direction === "borrowed")
    .reduce((s, l) => s + Number(l.amount), 0);

  const gainColor = inv.totalGain >= 0 ? "text-green-600" : "text-red-600";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="bg-black text-white rounded-2xl p-5">
        <p className="text-sm opacity-70">Total balance (all wallets)</p>
        <p className="text-3xl font-bold break-words">{inr(total)}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(wallets ?? []).map((w) => (
          <div key={w.id} className="bg-white rounded-2xl shadow p-4">
            <p className="text-xs uppercase text-gray-500">{w.type}</p>
            <p className="font-semibold">{w.name}</p>
            <p className="text-lg">{inr(w.balance)}</p>
          </div>
        ))}
      </div>
      {(wallets ?? []).length === 0 && (
        <p className="text-gray-500">No wallets yet. Create one in the Wallets tab.</p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs text-gray-500">Income · {rangeLabel}</p>
          <p className="text-lg font-semibold text-green-600 break-words">{inr(rangeIncome)}</p>
        </div>
        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs text-gray-500">Expense · {rangeLabel}</p>
          <p className="text-lg font-semibold text-red-600 break-words">{inr(rangeExpense)}</p>
        </div>
        <Link href="/dashboard/loans" className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs text-gray-500">To receive (lent)</p>
          <p className="text-lg font-semibold break-words">{inr(toReceive)}</p>
        </Link>
        <Link href="/dashboard/loans" className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs text-gray-500">To pay (borrowed)</p>
          <p className="text-lg font-semibold break-words">{inr(toPay)}</p>
        </Link>
      </div>

      <div className="bg-white rounded-2xl shadow p-4 space-y-3">
        <p className="text-sm font-medium">Show income and expense for</p>
        <div className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={`/dashboard?range=${r.key}`}
              className={`rounded-full border px-3 py-1 text-sm ${
                rangeKey === r.key ? "bg-black text-white border-black" : "hover:bg-gray-100"
              }`}
            >
              {r.label}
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

      <Charts bars={bars} categories={categories} rangeLabel={rangeLabel} />

      {inv.investments.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Investments</h2>
            <Link href="/dashboard/investments" className="text-sm underline">
              Manage
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl shadow p-4">
              <p className="text-xs text-gray-500">Invested</p>
              <p className="text-lg font-semibold break-words">{inr(inv.totalInvested)}</p>
            </div>
            <div className="bg-white rounded-2xl shadow p-4">
              <p className="text-xs text-gray-500">Current value</p>
              <p className="text-lg font-semibold break-words">{inr(inv.totalValue)}</p>
            </div>
            <div className="bg-white rounded-2xl shadow p-4">
              <p className="text-xs text-gray-500">Profit / Loss</p>
              <p className={`text-lg font-semibold break-words ${gainColor}`}>
                {inr(inv.totalGain)}
              </p>
              <p className={`text-xs ${gainColor}`}>
                {inv.totalPct >= 0 ? "+" : ""}
                {inv.totalPct.toFixed(2)}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InvestmentLine series={inv.series} />
            <AllocationPie data={inv.byType} />
          </div>
        </div>
      )}
    </div>
  );
}