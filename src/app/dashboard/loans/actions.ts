"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addLoan(formData: FormData) {
  const person = String(formData.get("person") ?? "").trim();
  const amount = Number(formData.get("amount"));
  const direction = String(formData.get("direction") ?? "");
  const wallet_id = String(formData.get("wallet_id") ?? "");
  const date = String(formData.get("date") ?? "");

  if (!person || !Number.isFinite(amount) || amount <= 0) return;
  if (!["lent", "borrowed"].includes(direction) || !wallet_id || !date) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_loan", {
    p_person: person,
    p_amount: amount,
    p_direction: direction,
    p_wallet_id: wallet_id,
    p_date: date,
  });
  if (error) console.error("addLoan error:", error);
  revalidatePath("/dashboard", "layout");
}

export async function returnLoan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const supabase = await createClient();
  const { error } = await supabase.rpc("return_loan", { p_id: id, p_date: date });
  if (error) console.error("returnLoan error:", error);
  revalidatePath("/dashboard", "layout");
}

export async function deleteLoan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_loan", { p_id: id });
  if (error) console.error("deleteLoan error:", error);
  revalidatePath("/dashboard", "layout");
}