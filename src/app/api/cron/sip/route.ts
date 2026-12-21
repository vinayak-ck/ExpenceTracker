import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { refreshInvestment } from "@/lib/nav";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const admin = createAdminClient();

  const { data, error } = await admin.rpc("process_due_sips", { p_today: today });
  if (error) {
    console.error("SIP cron error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let refreshed = 0;
  const { data: tracked } = await admin
    .from("investments")
    .select("id, user_id, scheme_code, units")
    .not("scheme_code", "is", null);

  for (const inv of tracked ?? []) {
    try {
      if (await refreshInvestment(admin, inv, today)) refreshed++;
    } catch (e) {
      console.error("NAV refresh failed for", inv.id, e);
    }
  }

  return NextResponse.json({ ok: true, processed: data, refreshed, date: today });
}