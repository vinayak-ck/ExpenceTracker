import type { SupabaseClient } from "@supabase/supabase-js";

type NavPoint = { date: string; nav: number }; // date = YYYY-MM-DD, newest first

export async function fetchNavs(code: string): Promise<NavPoint[]> {
  const res = await fetch(`https://api.mfapi.in/mf/${encodeURIComponent(code)}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`NAV API error ${res.status}`);
  const json = await res.json();
  const arr: { date: string; nav: string }[] = Array.isArray(json?.data) ? json.data : [];

  return arr
    .map((d) => {
      const [dd, mm, yy] = String(d.date).split("-");
      return { date: `${yy}-${mm}-${dd}`, nav: Number(d.nav) };
    })
    .filter((p) => Number.isFinite(p.nav) && p.nav > 0)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

function navOnOrBefore(navs: NavPoint[], date: string): NavPoint {
  return navs.find((p) => p.date <= date) ?? navs[navs.length - 1];
}

type Inv = {
  id: string;
  user_id: string;
  scheme_code: string;
  units: number | string;
};

// Adds units for new SIPs, then stores today's value (units x latest NAV).
export async function refreshInvestment(
  supabase: SupabaseClient,
  inv: Inv,
  today: string
): Promise<boolean> {
  const navs = await fetchNavs(inv.scheme_code);
  if (navs.length === 0) return false;

  let units = Number(inv.units);
  let changed = false;

  const { data: entries } = await supabase
    .from("investment_entries")
    .select("id, amount, entry_date")
    .eq("investment_id", inv.id)
    .in("kind", ["sip", "lump"])
    .is("units", null);

  for (const e of entries ?? []) {
    const p = navOnOrBefore(navs, e.entry_date);
    const u = Math.round((Number(e.amount) / p.nav) * 10000) / 10000;
    const { error } = await supabase
      .from("investment_entries")
      .update({ units: u })
      .eq("id", e.id);
    if (!error) {
      units += u;
      changed = true;
    }
  }

  if (changed) {
    units = Math.round(units * 10000) / 10000;
    await supabase.from("investments").update({ units }).eq("id", inv.id);
  }

  if (units <= 0) return false;

  const value = Math.round(units * navs[0].nav * 100) / 100;
  const { error } = await supabase.from("investment_values").upsert(
    {
      user_id: inv.user_id,
      investment_id: inv.id,
      value_date: today,
      current_value: value,
      source: "auto",
      nav: navs[0].nav,
      nav_date: navs[0].date,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "investment_id,value_date" }
  );
  return !error;
}