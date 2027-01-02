import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isStale, loadAmfi, type NavPoint } from "@/lib/nav";

export const dynamic = "force-dynamic";

type Found = { schemeCode: number; schemeName: string };

const rank = (name: string) =>
  (/direct/i.test(name) ? 2 : 0) +
  (/growth/i.test(name) ? 1 : 0) -
  (/idcw|dividend|payout|reinvest/i.test(name) ? 1 : 0);

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 3) return NextResponse.json({ results: [] });

  let found: Found[] = [];
  try {
    const res = await fetch(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(q)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error("search failed");
    const json = await res.json();
    found = Array.isArray(json) ? json : [];
  } catch {
    return NextResponse.json({ results: [], error: "Search service unavailable" });
  }

  // cross-check with the official list so closed or merged plans are marked
  let amfi: Map<string, NavPoint> | null = null;
  try {
    amfi = await loadAmfi();
  } catch {
    amfi = null;
  }
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const results = found
    .map((r) => {
      const a = amfi?.get(String(r.schemeCode));
      return {
        schemeCode: r.schemeCode,
        schemeName: r.schemeName,
        navDate: a?.date ?? null,
        stale: amfi ? !a || isStale(a.date, today) : false,
      };
    })
    .sort((x, y) => Number(x.stale) - Number(y.stale) || rank(y.schemeName) - rank(x.schemeName))
    .slice(0, 25);

  return NextResponse.json({ results });
}