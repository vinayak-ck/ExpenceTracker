import type { SupabaseClient } from "@supabase/supabase-js";

export type NavPoint = { date: string; nav: number }; // date = YYYY-MM-DD

const DAY = 86400000;
export const STALE_DAYS = 5;

export const navAge = (navDate: string, today: string) =>
  Math.round((Date.parse(today) - Date.parse(navDate)) / DAY);

export const isStale = (navDate: string, today: string) => navAge(navDate, today) > STALE_DAYS;

// ---------- source 1: MFAPI, a community API with the full price history ----------
export async function fetchNavs(code: string): Promise<NavPoint[]> {
  const res = await fetch(`https://api.mfapi.in/mf/${encodeURIComponent(code)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`MFAPI error ${res.status}`);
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

// ---------- source 2: AMFI, the official daily price file of every fund ----------
const MONTHS: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

let amfiCache: { at: number; map: Map<string, NavPoint> } | null = null;

export async function loadAmfi(): Promise<Map<string, NavPoint>> {
  if (amfiCache && Date.now() - amfiCache.at < 10 * 60 * 1000) return amfiCache.map;

  const urls = [
    "https://portal.amfiindia.com/spages/NAVAll.txt",
    "https://www.amfiindia.com/spages/NAVAll.txt",
  ];
  let text = "";
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        cache: "no-store",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; ExpenseTracker/1.0)" },
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) {
        const body = await res.text();
        if (body.length > 100000) {
          text = body;
          break;
        }
      }
    } catch {
      // try the next address
    }
  }
  if (!text) throw new Error("AMFI price file could not be downloaded");

  // lines look like: code;isin;isin;scheme name;nav;01-Jan-2027
  const map = new Map<string, NavPoint>();
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(";");
    if (parts.length < 6) continue;
    const code = parts[0].trim();
    if (!/^\d+$/.test(code)) continue;
    const nav = Number(parts[parts.length - 2]);
    const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(parts[parts.length - 1].trim());
    if (!m || !Number.isFinite(nav) || nav <= 0) continue;
    const month = MONTHS[m[2].toLowerCase()];
    if (!month) continue;
    map.set(code, { date: `${m[3]}-${month}-${m[1].padStart(2, "0")}`, nav });
  }

  amfiCache = { at: Date.now(), map };
  return map;
}

export async function amfiLatest(code: string): Promise<NavPoint | null> {
  return (await loadAmfi()).get(code) ?? null;
}

// ---------- refresh one investment ----------
function navOnOrBefore(navs: NavPoint[], date: string): NavPoint {
  return navs.find((p) => p.date <= date) ?? navs[navs.length - 1];
}

type Inv = {
  id: string;
  user_id: string;
  scheme_code: string;
  units: number | string;
};

// Adds units for new SIPs, then stores today's value (units x latest price).
export async function refreshInvestment(
  supabase: SupabaseClient,
  inv: Inv,
  today: string
): Promise<boolean> {
  let history: NavPoint[] = [];
  try {
    history = await fetchNavs(inv.scheme_code);
  } catch (e) {
    console.error("MFAPI failed for scheme", inv.scheme_code, e);
  }

  let latest: NavPoint | null = history.length > 0 ? history[0] : null;

  // MFAPI has nothing, or is behind: use the official AMFI file instead
  if (!latest || isStale(latest.date, today)) {
    try {
      const official = await amfiLatest(inv.scheme_code);
      if (official && (!latest || official.date > latest.date)) latest = official;
    } catch (e) {
      console.error("AMFI fallback failed for scheme", inv.scheme_code, e);
    }
  }
  if (!latest) return false;

  let units = Number(inv.units);
  let changed = false;

  if (history.length > 0) {
    const { data: entries } = await supabase
      .from("investment_entries")
      .select("id, amount, entry_date")
      .eq("investment_id", inv.id)
      .in("kind", ["sip", "lump"])
      .is("units", null);

    for (const e of entries ?? []) {
      const p = navOnOrBefore(history, e.entry_date);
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
  }

  if (changed) {
    units = Math.round(units * 10000) / 10000;
    await supabase.from("investments").update({ units }).eq("id", inv.id);
  }

  if (units <= 0) return false;

  const value = Math.round(units * latest.nav * 100) / 100;
  const { error } = await supabase.from("investment_values").upsert(
    {
      user_id: inv.user_id,
      investment_id: inv.id,
      value_date: today,
      current_value: value,
      source: "auto",
      nav: latest.nav,
      nav_date: latest.date,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "investment_id,value_date" }
  );
  return !error;
}

// ---------- used by the "check the price source" link ----------
type SourceCheck = { ok: boolean; latest?: NavPoint; points?: number; error?: string };

export async function checkNav(code: string) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  let mfapi: SourceCheck;
  try {
    const h = await fetchNavs(code);
    mfapi = h.length
      ? { ok: true, latest: h[0], points: h.length }
      : { ok: false, error: "No data returned for this code" };
  } catch (e) {
    mfapi = { ok: false, error: e instanceof Error ? e.message : "Request failed" };
  }

  let amfi: SourceCheck;
  try {
    const a = await amfiLatest(code);
    amfi = a
      ? { ok: true, latest: a }
      : { ok: false, error: "Not in AMFI's current price list" };
  } catch (e) {
    amfi = { ok: false, error: e instanceof Error ? e.message : "Request failed" };
  }

  let verdict: string;
  if (mfapi.latest && amfi.latest) {
    const behind = navAge(mfapi.latest.date, amfi.latest.date);
    if (behind > 0) {
      verdict = `MFAPI is ${behind} day(s) behind AMFI. The app now uses AMFI automatically when MFAPI is behind.`;
    } else if (isStale(amfi.latest.date, today)) {
      verdict = `Both sources agree, but the newest price is ${navAge(
        amfi.latest.date,
        today
      )} days old. This fund is probably closed or merged. Search again and choose the current Direct Plan - Growth.`;
    } else {
      verdict = "Both sources agree and the price is recent. Prices for this fund are fine.";
    }
  } else if (mfapi.latest && !amfi.latest) {
    verdict = amfi.error?.startsWith("Not in")
      ? "AMFI no longer lists this scheme. It is probably closed or merged. Search again and choose the current Direct Plan - Growth."
      : "AMFI could not be reached just now, so only MFAPI was checked.";
  } else if (!mfapi.latest && amfi.latest) {
    verdict = "MFAPI has no data for this code, but AMFI does. The app will use AMFI.";
  } else {
    verdict = "Neither source returned a price. Check that the scheme code is right.";
  }

  return { today, code, mfapi, amfi, verdict };
}