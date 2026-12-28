"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { refreshInvestment } from "@/lib/nav";
import { ASSET_TYPES, loadInvestmentSummary } from "@/lib/investments";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const todayIST = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

async function refreshOne(supabase: SupabaseClient, id: string, today: string) {
  try {
    const { data: inv } = await supabase
      .from("investments")
      .select("id, user_id, scheme_code, units")
      .eq("id", id)
      .single();
    if (inv?.scheme_code) await refreshInvestment(supabase, inv, today);
  } catch (e) {
    console.error("NAV refresh failed:", e);
  }
}

export async function addInvestment(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const assetType = String(formData.get("asset_type") ?? "mutual_fund");
  const monthly = Number(formData.get("monthly") || 0);
  const day = Number(formData.get("day") || 1);
  const wallet_id = String(formData.get("wallet_id") ?? "");
  const already = Number(formData.get("already") || 0);
  const lump = Number(formData.get("lump") || 0);
  const skip = formData.get("skip") === "on";
  const scheme =
    assetType === "mutual_fund" ? String(formData.get("scheme_code") ?? "").trim() : "";
  const units = Number(formData.get("units") || 0);
  const currentValue = Number(formData.get("current_value") || 0);
  const today = todayIST();

  if (!name || !ASSET_TYPES.some((a) => a.value === assetType)) return;
  if (![monthly, already, lump, units, currentValue].every((n) => Number.isFinite(n) && n >= 0))
    return;
  if (!Number.isInteger(day) || day < 1 || day > 31) return;
  if ((monthly > 0 || lump > 0) && !wallet_id) return;

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_investment", {
    p_name: name,
    p_monthly: monthly,
    p_day: day,
    p_wallet_id: wallet_id || null,
    p_already: already,
    p_skip_this_month: monthly > 0 ? skip : false,
    p_date: today,
  });
  if (error || !id) {
    console.error("addInvestment error:", error);
    return;
  }

  await supabase.from("investments").update({ asset_type: assetType }).eq("id", id);

  if (lump > 0) {
    const { error: e2 } = await supabase.rpc("add_contribution", {
      p_investment_id: id,
      p_amount: lump,
      p_wallet_id: wallet_id,
      p_date: today,
      p_deduct: true,
    });
    if (e2) console.error("lump sum error:", e2);
  }

  if (scheme && units > 0) {
    // the units entered already include everything bought so far
    await supabase
      .from("investment_entries")
      .update({ units: 0 })
      .eq("investment_id", id)
      .in("kind", ["sip", "lump"])
      .is("units", null);
    await supabase.from("investments").update({ scheme_code: scheme, units }).eq("id", id);
    await refreshOne(supabase, id, today);
  } else if (currentValue > 0) {
    await supabase.from("investment_values").upsert(
      { investment_id: id, value_date: today, current_value: currentValue, source: "manual" },
      { onConflict: "investment_id,value_date" }
    );
  }

  revalidatePath("/dashboard", "layout");
}

export async function addContribution(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const amount = Number(formData.get("amount"));
  const wallet_id = String(formData.get("wallet_id") ?? "");
  const dateRaw = String(formData.get("date") ?? "");
  const date = DATE_RE.test(dateRaw) ? dateRaw : todayIST();
  const deduct = formData.get("deduct") === "on";

  if (!id || !Number.isFinite(amount) || amount <= 0) return;
  if (deduct && !wallet_id) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_contribution", {
    p_investment_id: id,
    p_amount: amount,
    p_wallet_id: deduct ? wallet_id : null,
    p_date: date,
    p_deduct: deduct,
  });
  if (error) {
    console.error("addContribution error:", error);
    return;
  }

  await refreshOne(supabase, id, todayIST());
  revalidatePath("/dashboard", "layout");
}

export async function updateInvestment(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const monthly = Number(formData.get("monthly") || 0);
  const day = Number(formData.get("day") || 1);
  const wallet_id = String(formData.get("wallet_id") ?? "");

  if (!id) return;
  if (!Number.isFinite(monthly) || monthly < 0) return;
  if (!Number.isInteger(day) || day < 1 || day > 31) return;
  if (monthly > 0 && !wallet_id) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("investments")
    .update({ monthly_amount: monthly, sip_day: day, wallet_id: wallet_id || null })
    .eq("id", id);
  if (error) console.error("updateInvestment error:", error);
  revalidatePath("/dashboard", "layout");
}

export async function toggleInvestment(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "true";
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("investments").update({ active: !active }).eq("id", id);
  revalidatePath("/dashboard", "layout");
}

export async function deleteInvestment(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("investments").delete().eq("id", id);
  revalidatePath("/dashboard", "layout");
}

// Manual mode: you type today's current value
export async function setCurrentValue(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const value = Number(formData.get("value"));
  if (!id || !Number.isFinite(value) || value < 0) return;

  const supabase = await createClient();
  const { error } = await supabase.from("investment_values").upsert(
    {
      investment_id: id,
      value_date: todayIST(),
      current_value: value,
      source: "manual",
      nav: null,
      nav_date: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "investment_id,value_date" }
  );
  if (error) console.error("setCurrentValue error:", error);
  revalidatePath("/dashboard", "layout");
}

// Auto mode (mutual funds): pick the fund and tell how many units you hold today
export async function setTracking(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const scheme = String(formData.get("scheme_code") ?? "").trim();
  const units = Number(formData.get("units"));
  if (!id || !scheme || !Number.isFinite(units) || units <= 0) return;

  const supabase = await createClient();

  await supabase
    .from("investment_entries")
    .update({ units: 0 })
    .eq("investment_id", id)
    .in("kind", ["sip", "lump"])
    .is("units", null);

  const { error } = await supabase
    .from("investments")
    .update({ scheme_code: scheme, units })
    .eq("id", id);
  if (error) {
    console.error("setTracking error:", error);
    return;
  }

  await refreshOne(supabase, id, todayIST());
  revalidatePath("/dashboard", "layout");
}

export async function stopTracking(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("investments").update({ scheme_code: null }).eq("id", id);
  revalidatePath("/dashboard", "layout");
}

export async function refreshAllValues() {
  const supabase = await createClient();
  const today = todayIST();
  const { data: tracked } = await supabase
    .from("investments")
    .select("id, user_id, scheme_code, units")
    .not("scheme_code", "is", null);

  for (const inv of tracked ?? []) {
    try {
      await refreshInvestment(supabase, inv, today);
    } catch (e) {
      console.error("NAV refresh failed for", inv.id, e);
    }
  }
  revalidatePath("/dashboard", "layout");
}

export async function withdrawInvestment(
  formData: FormData
): Promise<{ error?: string }> {
  const id = String(formData.get("id") ?? "");
  const amount = Number(formData.get("amount"));
  const wallet_id = String(formData.get("wallet_id") ?? "");
  const dateRaw = String(formData.get("date") ?? "");
  const credit = formData.get("credit") === "on";
  const today = todayIST();
  const date = DATE_RE.test(dateRaw) && dateRaw <= today ? dateRaw : today;

  if (!id) return { error: "Investment not found" };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a valid amount" };
  if (credit && !wallet_id) return { error: "Choose a wallet to credit" };

  const supabase = await createClient();
  const summary = await loadInvestmentSummary(supabase, today);
  const row = summary.rows.find((r) => r.inv.id === id);
  if (!row) return { error: "Investment not found" };

  const value = row.value;
  const cost = row.invested;
  if (value <= 0) return { error: "Nothing left to withdraw" };
  if (amount > value + 0.005) {
    return {
      error: `You can withdraw at most ${value.toFixed(2)}. Update the current value first if it has changed.`,
    };
  }

  const full = amount >= value - 0.005;
  const costRemoved = full ? cost : Math.round(((cost * amount) / value) * 100) / 100;
  const newValue = full ? 0 : Math.round((value - amount) * 100) / 100;

  const { error } = await supabase.rpc("withdraw_investment", {
    p_investment_id: id,
    p_amount: amount,
    p_cost_removed: costRemoved,
    p_old_value: value,
    p_new_value: newValue,
    p_wallet_id: credit ? wallet_id : null,
    p_date: date,
    p_today: today,
    p_credit: credit,
  });
  if (error) {
    console.error("withdrawInvestment error:", error);
    return { error: error.message };
  }

  revalidatePath("/dashboard", "layout");
  return {};
}

export async function undoEntry(
  formData: FormData
): Promise<{ error?: string; note?: string }> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Entry not found" };

  const supabase = await createClient();
  const { data: entry } = await supabase
    .from("investment_entries")
    .select("investment_id")
    .eq("id", id)
    .single();

  const { data, error } = await supabase.rpc("undo_investment_entry", { p_entry_id: id });
  if (error) {
    console.error("undoEntry error:", error);
    return { error: error.message };
  }

  if (entry?.investment_id) await refreshOne(supabase, entry.investment_id, todayIST());
  revalidatePath("/dashboard", "layout");
  return { note: typeof data === "string" ? data : "" };
}

const REFRESH_COOLDOWN_MS = 20000;

// id given = refresh one fund; no id = refresh every auto-tracked fund
export async function refreshValues(
  formData: FormData
): Promise<{ error?: string; message?: string }> {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const today = todayIST();

  let query = supabase
    .from("investments")
    .select("id, user_id, scheme_code, units")
    .not("scheme_code", "is", null);
  if (id) query = query.eq("id", id);

  const { data: tracked, error } = await query;
  if (error) return { error: error.message };
  if (!tracked || tracked.length === 0) {
    return { error: "No auto-tracked funds to refresh. Turn on auto NAV tracking first." };
  }

  // pressing again within a few seconds does not call the price service again
  const { data: recent } = await supabase
    .from("investment_values")
    .select("investment_id, updated_at")
    .eq("value_date", today)
    .in(
      "investment_id",
      tracked.map((t) => t.id)
    );
  const now = Date.now();
  const fresh = new Set(
    (recent ?? [])
      .filter((r) => r.updated_at && now - new Date(r.updated_at).getTime() < REFRESH_COOLDOWN_MS)
      .map((r) => r.investment_id)
  );

  let updated = 0;
  let skipped = 0;
  let failed = 0;
  for (const inv of tracked) {
    if (fresh.has(inv.id)) {
      skipped++;
      continue;
    }
    try {
      if (await refreshInvestment(supabase, inv, today)) updated++;
      else failed++;
    } catch (e) {
      console.error("NAV refresh failed for", inv.id, e);
      failed++;
    }
  }

  revalidatePath("/dashboard", "layout");

  if (updated === 0 && failed === 0) {
    return { message: "Already up to date. It was refreshed a moment ago." };
  }
  const parts: string[] = [];
  if (updated) parts.push(`Updated ${updated} ${updated === 1 ? "fund" : "funds"}`);
  if (skipped) parts.push(`${skipped} already fresh`);
  if (failed) parts.push(`${failed} could not be updated`);

  if (failed > 0 && updated === 0) {
    return { error: `${parts.join(", ")}. Try again in a minute.` };
  }
  return { message: `${parts.join(", ")}.` };
}