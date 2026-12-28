import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import ProgressBar from "@/components/ProgressBar";
import ConfirmDelete from "@/components/ConfirmDelete";
import ContributeForm from "./ContributeForm";
import { addGoal, updateGoal, deleteGoal, deleteContribution } from "./actions";

type Contribution = {
  id: string;
  amount: number | string;
  contribution_date: string;
  created_at: string;
};
type Goal = {
  id: string;
  name: string;
  target_amount: number | string;
  target_date: string | null;
  created_at: string;
  goal_contributions: Contribution[];
};

const DAY = 86400000;

const fmtDate = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function planText(remaining: number, targetDate: string | null, today: string) {
  if (!targetDate) return "No target date set";
  const days = Math.ceil((Date.parse(targetDate) - Date.parse(today)) / DAY);
  if (days < 0) return `Target date (${fmtDate(targetDate)}) has passed`;
  if (days === 0) return "Target date is today";
  const months = Math.max(1, Math.ceil(days / 30.44));
  return `Needs ${inr(Math.ceil(remaining / months))} a month for ${months} ${
    months === 1 ? "month" : "months"
  } to reach it by ${fmtDate(targetDate)}`;
}

export default async function GoalsPage() {
  const supabase = await createClient();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const { data } = await supabase
    .from("goals")
    .select(
      "id, name, target_amount, target_date, created_at, goal_contributions(id, amount, contribution_date, created_at)"
    )
    .order("created_at");

  const goals = ((data ?? []) as unknown as Goal[])
    .map((g) => {
      const target = Number(g.target_amount);
      const saved = Math.max(
        0,
        g.goal_contributions.reduce((s, c) => s + Number(c.amount), 0)
      );
      const history = [...g.goal_contributions].sort((a, b) =>
        a.contribution_date === b.contribution_date
          ? a.created_at < b.created_at
            ? 1
            : -1
          : a.contribution_date < b.contribution_date
          ? 1
          : -1
      );
      return { g, target, saved, ratio: target > 0 ? saved / target : 0, done: saved >= target, history };
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.g.target_date ?? "9999") < (b.g.target_date ?? "9999") ? -1 : 1;
    });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl">Savings goals</h1>
        <p className="text-sm text-gray-500">
          Money you add to a goal is only tracked here. It stays in its wallet.
        </p>
      </div>

      <form
        action={addGoal}
        className="grid grid-cols-1 gap-2 rounded-2xl bg-white p-4 shadow sm:grid-cols-[2fr_1fr_1fr_auto]"
      >
        <input
          name="name"
          placeholder="Goal (e.g. Laptop)"
          maxLength={60}
          required
          className="rounded-lg border px-3 py-2"
        />
        <input
          name="target"
          type="number"
          step="0.01"
          min="0"
          placeholder="Target amount"
          required
          className="rounded-lg border px-3 py-2"
        />
        <input
          name="target_date"
          type="date"
          min={today}
          aria-label="Target date (optional)"
          className="rounded-lg border px-3 py-2"
        />
        <button className="rounded-lg bg-brand px-5 py-2 text-white">Create goal</button>
      </form>

      {goals.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-gray-500 shadow">
          No goals yet. Name something you are saving for and set a target.
        </p>
      ) : (
        <div className="space-y-4">
          {goals.map(({ g, target, saved, ratio, done, history }) => (
            <section key={g.id} className="space-y-3 rounded-2xl bg-white p-4 shadow sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">
                    {g.name}
                    {done && (
                      <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                        Reached
                      </span>
                    )}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {done ? "Goal complete" : planText(target - saved, g.target_date, today)}
                  </p>
                </div>
                <p className="figure text-xl font-semibold">
                  {inr(saved)}
                  <span className="text-sm font-normal text-gray-500"> of {inr(target)}</span>
                </p>
              </div>

              <ProgressBar ratio={ratio} barClass={done ? "bg-green-600" : "bg-brand"} />
              <p className="text-sm text-gray-600">
                {Math.round(Math.min(ratio, 1) * 100)}% saved
                {!done && `, ${inr(target - saved)} to go`}
              </p>

              <details>
                <summary className="text-sm text-blue-600">Add or take out money</summary>
                <ContributeForm goalId={g.id} today={today} />
              </details>

              <details>
                <summary className="text-sm text-blue-600">History ({history.length})</summary>
                {history.length === 0 ? (
                  <p className="pt-2 text-sm text-gray-500">Nothing added yet.</p>
                ) : (
                  <ul className="divide-y pt-1">
                    {history.slice(0, 8).map((c) => {
                      const amt = Number(c.amount);
                      return (
                        <li
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                          <div>
                            <p className="text-sm font-medium">{amt > 0 ? "Added" : "Taken out"}</p>
                            <p className="text-xs text-gray-500">{fmtDate(c.contribution_date)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <p
                              className={`font-semibold ${
                                amt > 0 ? "text-green-700" : "text-red-600"
                              }`}
                            >
                              {amt > 0 ? "+" : "-"}
                              {inr(Math.abs(amt))}
                            </p>
                            <ConfirmDelete
                              action={deleteContribution}
                              id={c.id}
                              message="Undo this entry?"
                              label="Undo"
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {history.length > 8 && (
                  <p className="pt-1 text-xs text-gray-500">Showing the latest 8 entries.</p>
                )}
              </details>

              <details>
                <summary className="text-sm text-blue-600">Edit goal</summary>
                <form
                  action={updateGoal}
                  className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-[2fr_1fr_1fr_auto]"
                >
                  <input type="hidden" name="id" value={g.id} />
                  <input
                    name="name"
                    defaultValue={g.name}
                    maxLength={60}
                    required
                    className="rounded-lg border px-3 py-2"
                  />
                  <input
                    name="target"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={target}
                    required
                    className="rounded-lg border px-3 py-2"
                  />
                  <input
                    name="target_date"
                    type="date"
                    defaultValue={g.target_date ?? ""}
                    className="rounded-lg border px-3 py-2"
                  />
                  <button className="rounded-lg bg-brand px-5 py-2 text-white">Save</button>
                </form>
              </details>

              <ConfirmDelete
                action={deleteGoal}
                id={g.id}
                message={`Delete the goal "${g.name}" and its history? Your wallets are not affected.`}
                label="Delete goal"
              />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}