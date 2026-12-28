import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { inr, inrParts } from "@/lib/format";
import { loadInvestmentSummary } from "@/lib/investments";
import Charts from "./Charts";
import PlanWidgets from "./PlanWidgets";
import { InvestmentLine, AllocationPie } from "./investments/GrowthCharts";

type TotalRow = { bucket: string; income: number | string; expense: number | string };
type CatRow = { name: string; total: number | string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SHARE_COLORS = ["#ffffff", "#8fd1b0", "#e6c36e", "#b3a9f2", "#f0a08f", "#7cc3cf"];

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
  const longDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  });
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

  const walletList = (wallets ?? []).map((w, i) => ({
    id: w.id as string,
    name: w.name as string,
    type: w.type as string,
    balance: Number(w.balance),
    color: SHARE_COLORS[i % SHARE_COLORS.length],
  }));
  const total = walletList.reduce((s, w) => s + w.balance, 0);
  const positiveTotal = walletList.reduce((s, w) => s + Math.max(w.balance, 0), 0);
  const t = inrParts(total);

  const toReceive = (loans ?? [])
    .filter((l) => l.direction === "lent")
    .reduce((s, l) => s + Number(l.amount), 0);
  const toPay = (loans ?? [])
    .filter((l) => l.direction === "borrowed")
    .reduce((s, l) => s + Number(l.amount), 0);

  const gainColor = inv.totalGain >= 0 ? "text-green-600" : "text-red-600";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">Overview</h1>
          <p className="text-sm text-gray-500">{longDate}</p>
        </div>
        <Link
          href="/dashboard/transactions"
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white"
        >
          <Plus size={16} />
          Add transaction
        </Link>
      </div>

      {/* balance */}
      <section className="rounded-[20px] bg-brand p-5 text-white sm:p-7">
        <p className="text-sm text-white/70">Total balance</p>
        <p className="figure mt-1 text-4xl font-semibold break-words sm:text-5xl">
          {t.sign}₹{t.whole}
          <span className="text-xl text-white/60 sm:text-2xl">.{t.paise}</span>
        </p>

        {positiveTotal > 0 && (
          <div
            className="mt-5 flex h-2 overflow-hidden rounded-full bg-white/15"
            role="img"
            aria-label="Share of each wallet in the total balance"
          >
            {walletList
              .filter((w) => w.balance > 0)
              .map((w) => (
                <div
                  key={w.id}
                  style={{
                    width: `${(w.balance / positiveTotal) * 100}%`,
                    backgroundColor: w.color,
                  }}
                />
              ))}
          </div>
        )}

        {walletList.length > 0 ? (
          <ul className="mt-4 divide-y divide-white/15">
            {walletList.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: w.color }}
                  />
                  <span className="truncate text-sm font-medium">{w.name}</span>
                  <span className="text-xs text-white/60 capitalize">{w.type}</span>
                </span>
                <span className="text-sm whitespace-nowrap">{inr(w.balance)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-white/80">
            No wallets yet.{" "}
            <Link href="/dashboard/wallets" className="underline">
              Add your first wallet
            </Link>{" "}
            to start tracking.
          </p>
        )}
      </section>

      {/* income, expense and loans */}
      <section className="overflow-hidden rounded-2xl bg-white shadow">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <h2 className="font-semibold">Income and expense</h2>
            <p className="text-xs text-gray-500">{rangeLabel}</p>
          </div>
          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex gap-1 rounded-lg bg-gray-100 p-1 whitespace-nowrap">
              {RANGES.map((r) => (
                <Link
                  key={r.key}
                  href={`/dashboard?range=${r.key}`}
                  className={`rounded-md px-3 py-1.5 text-sm ${
                    rangeKey === r.key
                      ? "bg-white font-semibold shadow-sm"
                      : "text-gray-600 hover:text-brand"
                  }`}
                >
                  {r.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-gray-200 md:grid-cols-4">
          <div className="bg-white p-4">
            <p className="text-sm text-gray-500">Income</p>
            <p className="figure mt-0.5 text-xl font-semibold break-words text-green-600">
              {inr(rangeIncome)}
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-sm text-gray-500">Expense</p>
            <p className="figure mt-0.5 text-xl font-semibold break-words text-red-600">
              {inr(rangeExpense)}
            </p>
          </div>
          <Link href="/dashboard/loans" className="bg-white p-4 hover:bg-gray-50">
            <p className="text-sm text-gray-500">To receive</p>
            <p className="figure mt-0.5 text-xl font-semibold break-words">{inr(toReceive)}</p>
          </Link>
          <Link href="/dashboard/loans" className="bg-white p-4 hover:bg-gray-50">
            <p className="text-sm text-gray-500">To pay</p>
            <p className="figure mt-0.5 text-xl font-semibold break-words">{inr(toPay)}</p>
          </Link>
        </div>

        <details className="border-t px-4 py-1">
          <summary className="text-sm text-blue-600">Custom dates</summary>
          <form method="get" className="flex flex-wrap items-end gap-2 pt-2 pb-3">
            <label className="text-sm">
              From
              <input
                type="date"
                name="from"
                defaultValue={from}
                className="block rounded-lg border px-3 py-2"
              />
            </label>
            <label className="text-sm">
              To
              <input
                type="date"
                name="to"
                defaultValue={to}
                className="block rounded-lg border px-3 py-2"
              />
            </label>
            <button className="rounded-lg bg-brand px-4 py-2 text-white">Apply</button>
          </form>
        </details>
      </section>

      <PlanWidgets today={today} />

      <Charts bars={bars} categories={categories} rangeLabel={rangeLabel} />

      {inv.investments.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Investments</h2>
            <Link href="/dashboard/investments" className="text-sm text-blue-600 underline">
              Manage
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl bg-white shadow">
            <div className="grid grid-cols-1 gap-px bg-gray-200 sm:grid-cols-3">
              <div className="bg-white p-4">
                <p className="text-sm text-gray-500">Invested</p>
                <p className="figure mt-0.5 text-xl font-semibold break-words">
                  {inr(inv.totalInvested)}
                </p>
              </div>
              <div className="bg-white p-4">
                <p className="text-sm text-gray-500">Current value</p>
                <p className="figure mt-0.5 text-xl font-semibold break-words">
                  {inr(inv.totalValue)}
                </p>
              </div>
              <div className="bg-white p-4">
                <p className="text-sm text-gray-500">Profit or loss</p>
                <p className={`figure mt-0.5 text-xl font-semibold break-words ${gainColor}`}>
                  {inr(inv.totalGain)}
                  <span className="ml-2 text-sm font-medium">
                    {inv.totalPct >= 0 ? "+" : ""}
                    {inv.totalPct.toFixed(2)}%
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <InvestmentLine series={inv.series} />
            <AllocationPie data={inv.byType} />
          </div>
        </section>
      )}
    </div>
  );
}