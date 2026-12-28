import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Returns the logged-in user only if they are an admin, otherwise null.
export async function getAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  return user;
}

// For pages: sends everyone else back to the normal dashboard.
export async function requireAdmin() {
  const user = await getAdminUser();
  if (!user) redirect("/dashboard");
  return user;
}