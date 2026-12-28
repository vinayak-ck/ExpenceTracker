import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TABLES = [
  "wallets",
  "categories",
  "transactions",
  "loans",
  "investments",
  "investment_entries",
  "investment_values",
  "transfers",
  "budgets",
  "goals",
  "goal_contributions",
];

async function fetchAll(supabase: SupabaseClient, table: string) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const backup: Record<string, unknown> = {
      exported_at: new Date().toISOString(),
      email: user.email,
    };
    for (const t of TABLES) backup[t] = await fetchAll(supabase, t);

    const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    return new NextResponse(JSON.stringify(backup, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="expense-tracker-backup-${day}.json"`,
      },
    });
  } catch (e) {
    console.error("export failed:", e);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}