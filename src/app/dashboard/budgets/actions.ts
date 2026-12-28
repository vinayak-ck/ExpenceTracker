"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addBudget(formData: FormData) {
  const category_id = String(formData.get("category_id") ?? "");
  const limit = Number(formData.get("limit"));
  if (!category_id || !Number.isFinite(limit) || limit <= 0) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("budgets")
    .insert({ category_id, monthly_limit: limit });

  // already has a budget: just change its limit
  if (error?.code === "23505") {
    await supabase.from("budgets").update({ monthly_limit: limit }).eq("category_id", category_id);
  } else if (error) {
    console.error("addBudget error:", error);
  }
  revalidatePath("/dashboard", "layout");
}

export async function updateBudget(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const limit = Number(formData.get("limit"));
  if (!id || !Number.isFinite(limit) || limit <= 0) return;

  const supabase = await createClient();
  const { error } = await supabase.from("budgets").update({ monthly_limit: limit }).eq("id", id);
  if (error) console.error("updateBudget error:", error);
  revalidatePath("/dashboard", "layout");
}

export async function deleteBudget(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("budgets").delete().eq("id", id);
  revalidatePath("/dashboard", "layout");
}