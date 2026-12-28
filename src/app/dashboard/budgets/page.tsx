import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import ProgressBar from "@/components/ProgressBar";
import ConfirmDelete from "@/components/ConfirmDelete";
import {
  currentMonth,
  isMonth,
  monthBounds,
  monthLabel,
  shiftMonth,
  toneOf,
} from "@/lib/plan";
import { addBudget, updateBudget, deleteBudget } from "./actions";

type Status = {
  budget_id: string;
  category_id: string;
  category_name: string;
  monthly_limit: number | string;
  spent: number | string;
};
type Spend = { name: string; total: number | string };

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const sp = await searchParams;
  const nowMonth = currentMonth();
  const month = isMonth(sp.month) && (sp.month as string) <= nowMonth ? (sp.month as string) : nowMonth;
  const isCurrent = month === nowMonth;
  const { from, to } = monthBounds(month);

  const supabase = await createClient();
  const [{ data: statusRaw }, { data: cats }, { data: spendRaw }] = await Promise.all([
    supabase.rpc("budget_status", { p_from: from, p_to: to }),
    supabase.from("categories").select("id, name").eq("type", "expense").order("name"),
    supabase.rpc("expense_by_category", { p_from: from, p_to: to }),
  ]);

  const budgets = ((statusRaw ?? []) as Status[]).map((b) => {
    const limit = Number(b.monthly_limit);
    const spent = Number(b.spent);
    return { id: b.budget_id, categoryId: b.category_id, name: b.category_name, limit, spent, ratio: limit > 0 ? spent / limit : 0 };
  });

  const budgetedIds = new Set(budgets.map((b) => b.categoryId));
  const budgetedNames = new Set(budgets.map((b) => b.name));
  const available = (cats ?? []).filter((c) => !budgetedIds.has(c.id));
  const unbudgeted = ((spendRaw ?? []) as Spend[])
    .filter((s) => !budgetedNames.has(s.name))
    .map((s) => ({ name: s.name, total: Number(s.total) }));

  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const left = totalLimit - totalSpent;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">Budgets</h1>
          <p className="text-sm text-gray-500">Monthly spending limits for each category</p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg bg-white p-1 shadow">
          <Link
            href={`/dashboard/budgets?month=${shiftMonth(month, -1)}`}
            aria-label="Previous month"
            className="rounded-md p-2 hover:bg-gray-100"
          >
            <ChevronLeft size={18} />
          </Link>
          <span className="min-w-36 text-center text-sm font-medium">{monthLabel(month)}</span>
          {isCurrent ? (
            <span className="p-2 text-gray-300">
              <ChevronRight size={18} />
            </span>
          ) : (
            <Link
              href={`/dashboard/budgets?month=${shiftMonth(month, 1)}`}
              aria-label="Next month"
              className="rounded-md p-2 hover:bg-gray-100"
            >
              <ChevronRight size={18} />
            </Link>
          )}
        </div>
      </div>

      {budgets.length > 0 && (
        <div className="overflow-hidden rounded-2xl bg-white shadow">
          <div className="grid grid-cols-1 gap-px bg-gray-200 sm:grid-cols-3">
            <div className="bg-white p-4">
              <p className="text-sm text-gray-500">Budgeted</p>
              <p className="figure mt-0.5 text-xl font-semibold break-words">{inr(totalLimit)}</p>
            </div>
            <div className="bg-white p-4">
              <p className="text-sm text-gray-500">Spent</p>
              <p className="figure mt-0.5 text-xl font-semibold break-words">{inr(totalSpent)}</p>
            </div>
            <div className="bg-white p-4">
              <p className="text-sm text-gray-500">{left >= 0 ? "Left" : "Over by"}</p>
              <p
                className={`figure mt-0.5 text-xl font-semibold break-words ${
                  left >= 0 ? "text-green-600" : "text-red-600"
                }`}
              >
                {inr(Math.abs(left))}
              </p>
            </div>
          </div>
        </div>
      )}

      {available.length > 0 && (
        <form
          action={addBudget}
          className="grid grid-cols-1 gap-2 rounded-2xl bg-white p-4 shadow sm:grid-cols-[1fr_1fr_auto]"
        >
          <select
            name="category_id"
            defaultValue=""
            required
            className="rounded-lg border px-3 py-2"
          >
            <option value="" disabled>
              Category
            </option>
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            name="limit"
            type="number"
            step="0.01"
            min="0"
            placeholder="Monthly limit"
            required
            className="rounded-lg border px-3 py-2"
          />
          <button className="rounded-lg bg-brand px-5 py-2 text-white">Set budget</button>
        </form>
      )}

      {budgets.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-gray-500 shadow">
          No budgets yet. Pick a category above and give it a monthly limit.
        </p>
      ) : (
        <ul className="divide-y rounded-2xl bg-white shadow">
          {budgets.map((b) => {
            const tone = toneOf(b.ratio);
            const over = b.spent > b.limit;
            return (
              <li key={b.id} className="space-y-2 p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{b.name}</p>
                  <p className={`text-sm font-medium ${tone.text}`}>
                    {over ? `Over by ${inr(b.spent - b.limit)}` : `${inr(b.limit - b.spent)} left`}
                  </p>
                </div>
                <ProgressBar ratio={b.ratio} barClass={tone.bar} />
                <p className="text-sm text-gray-600">
                  {inr(b.spent)} of {inr(b.limit)}, {Math.round(b.ratio * 100)}% used
                </p>

                <div className="flex flex-wrap items-start gap-2 pt-1">
                  <details>
                    <summary className="text-sm text-blue-600">Change limit</summary>
                    <form action={updateBudget} className="flex gap-2 pt-2">
                      <input type="hidden" name="id" value={b.id} />
                      <input
                        name="limit"
                        type="number"
                        step="0.01"
                        min="0"
                        defaultValue={b.limit}
                        required
                        className="w-36 rounded-lg border px-3 py-2"
                      />
                      <button className="rounded-lg bg-brand px-4 py-2 text-white">Save</button>
                    </form>
                  </details>
                  <ConfirmDelete
                    action={deleteBudget}
                    id={b.id}
                    message={`Remove the ${b.name} budget? Your transactions are not affected.`}
                    label="Remove"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {unbudgeted.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow">
          <h2 className="font-semibold">Spending without a budget</h2>
          <p className="text-sm text-gray-500">{monthLabel(month)}</p>
          <ul className="mt-2 divide-y">
            {unbudgeted.map((s) => (
              <li key={s.name} className="flex justify-between gap-3 py-2 text-sm">
                <span>{s.name}</span>
                <span className="font-medium">{inr(s.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}