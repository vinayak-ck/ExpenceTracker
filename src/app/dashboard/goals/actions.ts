"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const todayIST = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

function readGoal(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const target = Number(formData.get("target"));
  const dateRaw = String(formData.get("target_date") ?? "");
  if (!name || name.length > 60) return null;
  if (!Number.isFinite(target) || target <= 0) return null;
  return { name, target_amount: target, target_date: DATE_RE.test(dateRaw) ? dateRaw : null };
}

export async function addGoal(formData: FormData) {
  const goal = readGoal(formData);
  if (!goal) return;
  const supabase = await createClient();
  const { error } = await supabase.from("goals").insert(goal);
  if (error) console.error("addGoal error:", error);
  revalidatePath("/dashboard", "layout");
}

export async function updateGoal(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const goal = readGoal(formData);
  if (!id || !goal) return;
  const supabase = await createClient();
  const { error } = await supabase.from("goals").update(goal).eq("id", id);
  if (error) console.error("updateGoal error:", error);
  revalidatePath("/dashboard", "layout");
}

export async function deleteGoal(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("goals").delete().eq("id", id);
  revalidatePath("/dashboard", "layout");
}

// mode "add" puts money towards the goal, "out" takes some back out
export async function addContribution(formData: FormData): Promise<{ error?: string }> {
  const goalId = String(formData.get("goal_id") ?? "");
  const amount = Number(formData.get("amount"));
  const mode = String(formData.get("mode") ?? "add");
  const dateRaw = String(formData.get("date") ?? "");
  const today = todayIST();
  const date = DATE_RE.test(dateRaw) && dateRaw <= today ? dateRaw : today;

  if (!goalId) return { error: "Goal not found" };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a valid amount" };

  const supabase = await createClient();

  if (mode === "out") {
    const { data } = await supabase
      .from("goal_contributions")
      .select("amount")
      .eq("goal_id", goalId);
    const saved = (data ?? []).reduce((s, r) => s + Number(r.amount), 0);
    if (amount > saved + 0.005) {
      return { error: `You can take out at most ${saved.toFixed(2)}` };
    }
  }

  const { error } = await supabase.from("goal_contributions").insert({
    goal_id: goalId,
    amount: mode === "out" ? -amount : amount,
    contribution_date: date,
  });
  if (error) return { error: error.message };

  revalidatePath("/dashboard", "layout");
  return {};
}

export async function deleteContribution(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("goal_contributions").delete().eq("id", id);
  revalidatePath("/dashboard", "layout");
}