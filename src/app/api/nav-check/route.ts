import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkNav } from "@/lib/nav";

export const dynamic = "force-dynamic";

// open /api/nav-check?code=120716 while logged in to see what each price source says
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const code = new URL(request.url).searchParams.get("code")?.trim() ?? "";
  if (!/^\d{3,8}$/.test(code)) {
    return NextResponse.json({ error: "Add ?code=SCHEME_CODE to the address" }, { status: 400 });
  }
  return NextResponse.json(await checkNav(code));
}