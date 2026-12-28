import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import ProgressBar from "@/components/ProgressBar";
import { monthBounds, toneOf } from "@/lib/plan";

type Status = {
  category_name: string;
  monthly_limit: number | string;
  spent: number | string;
};
type GoalRow = {
  id: string;
  name: string;
  target_amount: number | string;
  goal_contributions: { amount: number | string }[];
};

export default async function PlanWidgets({ today }: { today: string }) {
  const supabase = await createClient();
  const { from, to } = monthBounds(today.slice(0, 7));

  const [{ data: bRaw }, { data: gRaw }] = await Promise.all([
    supabase.rpc("budget_status", { p_from: from, p_to: to }),
    supabase
      .from("goals")
      .select("id, name, target_amount, goal_contributions(amount)")
      .order("created_at"),
  ]);

  const budgets = ((bRaw ?? []) as Status[])
    .map((b) => {
      const limit = Number(b.monthly_limit);
      const spent = Number(b.spent);
      return { name: b.category_name, limit, spent, ratio: limit > 0 ? spent / limit : 0 };
    })
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, 3);

  const goals = ((gRaw ?? []) as unknown as GoalRow[])
    .map((g) => {
      const target = Number(g.target_amount);
      const saved = Math.max(
        0,
        g.goal_contributions.reduce((s, c) => s + Number(c.amount), 0)
      );
      return { id: g.id, name: g.name, saved, target, ratio: target > 0 ? saved / target : 0 };
    })
    .filter((g) => g.ratio < 1)
    .slice(0, 3);

  if (budgets.length === 0 && goals.length === 0) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow">
        <p className="text-sm text-gray-600">
          Plan ahead:{" "}
          <Link href="/dashboard/budgets" className="text-blue-600 underline">
            set a monthly budget
          </Link>{" "}
          or{" "}
          <Link href="/dashboard/goals" className="text-blue-600 underline">
            create a savings goal
          </Link>
          .
        </p>
      </section>
    );
  }

  return (
    <div
      className={`grid gap-4 ${budgets.length > 0 && goals.length > 0 ? "md:grid-cols-2" : ""}`}
    >
      {budgets.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Budgets this month</h2>
            <Link href="/dashboard/budgets" className="text-sm text-blue-600 underline">
              Manage
            </Link>
          </div>
          <ul className="space-y-3">
            {budgets.map((b) => {
              const tone = toneOf(b.ratio);
              return (
                <li key={b.name} className="space-y-1.5">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-medium">{b.name}</span>
                    <span className={tone.text}>
                      {inr(b.spent)} of {inr(b.limit)}
                    </span>
                  </div>
                  <ProgressBar ratio={b.ratio} barClass={tone.bar} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {goals.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Savings goals</h2>
            <Link href="/dashboard/goals" className="text-sm text-blue-600 underline">
              Manage
            </Link>
          </div>
          <ul className="space-y-3">
            {goals.map((g) => (
              <li key={g.id} className="space-y-1.5">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-medium">{g.name}</span>
                  <span className="text-gray-600">
                    {inr(g.saved)} of {inr(g.target)}
                  </span>
                </div>
                <ProgressBar ratio={g.ratio} barClass="bg-brand" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}