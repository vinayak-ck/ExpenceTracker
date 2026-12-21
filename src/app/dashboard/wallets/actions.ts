"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const TYPES = ["cash", "bank", "savings", "other"];

function parse(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "cash");
  const rawBalance = String(formData.get("balance") ?? "0").trim();
  const balance = rawBalance === "" ? 0 : Number(rawBalance);
  if (!name || !TYPES.includes(type) || !Number.isFinite(balance)) return null;
  return { name, type, balance };
}

export async function createWallet(
  formData: FormData
): Promise<{ error?: string }> {
  const data = parse(formData);
  if (!data) return { error: "Enter a valid name and balance" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expired. Log out and log in again." };

  const { error } = await supabase
    .from("wallets")
    .insert({ ...data, user_id: user.id });

  if (error) {
    console.error("createWallet error:", error);
    return { error: error.message };
  }

  revalidatePath("/dashboard", "layout");
  return {};
}

export async function updateWallet(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const data = parse(formData);
  if (!id || !data) return;
  const supabase = await createClient();
  const { error } = await supabase.from("wallets").update(data).eq("id", id);
  if (error) console.error("updateWallet error:", error);
  revalidatePath("/dashboard", "layout");
}

export async function deleteWallet(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("wallets").delete().eq("id", id);
  if (error) console.error("deleteWallet error:", error);
  revalidatePath("/dashboard", "layout");
}