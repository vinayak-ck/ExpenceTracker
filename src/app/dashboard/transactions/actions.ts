"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addTransaction(
  formData: FormData
): Promise<{ error?: string }> {
  const type = String(formData.get("type") ?? "");
  const amount = Number(formData.get("amount"));
  const wallet_id = String(formData.get("wallet_id") ?? "");
  const category_id = String(formData.get("category_id") ?? "");
  const date = String(formData.get("date") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!["income", "expense"].includes(type)) return { error: "Choose income or expense" };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a valid amount" };
  if (!wallet_id) return { error: "Choose a wallet" };
  if (!category_id) return { error: "Choose a category" };
  if (!date) return { error: "Choose a date" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_transaction", {
    p_wallet_id: wallet_id,
    p_category_id: category_id,
    p_type: type,
    p_amount: amount,
    p_note: note || null,
    p_date: date,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard", "layout");
  return {};
}

export async function deleteTransaction(
  formData: FormData
): Promise<{ error?: string; note?: string }> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Transaction not found" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("delete_transaction", { p_id: id });
  if (error) {
    console.error("deleteTransaction error:", error);
    return { error: error.message };
  }

  revalidatePath("/dashboard", "layout");
  return { note: typeof data === "string" ? data : "" };
}

export async function addTransfer(formData: FormData): Promise<{ error?: string }> {
  const from = String(formData.get("from_wallet_id") ?? "");
  const to = String(formData.get("to_wallet_id") ?? "");
  const amount = Number(formData.get("amount"));
  const date = String(formData.get("date") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!from || !to) return { error: "Choose both wallets" };
  if (from === to) return { error: "Choose two different wallets" };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a valid amount" };
  if (!date) return { error: "Choose a date" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_transfer", {
    p_from: from,
    p_to: to,
    p_amount: amount,
    p_note: note || null,
    p_date: date,
  });
  if (error) return { error: error.message };

  revalidatePath("/dashboard", "layout");
  return {};
}

export async function deleteTransfer(formData: FormData): Promise<{ error?: string }> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Transfer not found" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_transfer", { p_id: id });
  if (error) return { error: error.message };

  revalidatePath("/dashboard", "layout");
  return {};
}