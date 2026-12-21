"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const PROTECTED = ["Investment / SIP", "Investment Redemption"];

export async function addCategory(formData: FormData): Promise<{ error?: string }> {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "");

  if (!name || name.length > 40) return { error: "Enter a name (max 40 characters)" };
  if (!["income", "expense"].includes(type)) return { error: "Choose income or expense" };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ name, type });
  if (error) {
    if (error.code === "23505") return { error: "That category already exists" };
    return { error: error.message };
  }
  revalidatePath("/dashboard", "layout");
  return {};
}

export async function deleteCategory(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("name").eq("id", id).single();
  if (!data || PROTECTED.includes(data.name)) return;

  await supabase.from("categories").delete().eq("id", id);
  revalidatePath("/dashboard", "layout");
}

export async function restoreDefaultCategories() {
  const supabase = await createClient();
  const { error } = await supabase.rpc("restore_default_categories");
  if (error) console.error("restoreDefaultCategories error:", error);
  revalidatePath("/dashboard", "layout");
}