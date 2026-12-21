import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 3) return NextResponse.json({ results: [] });

  try {
    const res = await fetch(
      `https://api.mfapi.in/mf/search?q=${encodeURIComponent(q)}`,
      { cache: "no-store" }
    );
    if (!res.ok) throw new Error("search failed");
    const json = await res.json();
    return NextResponse.json({ results: Array.isArray(json) ? json.slice(0, 20) : [] });
  } catch {
    return NextResponse.json({ results: [], error: "Search service unavailable" });
  }
}