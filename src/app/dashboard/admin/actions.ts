"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminUser } from "@/lib/admin";

type Result = { error?: string; ok?: string };
type Guard = { error: string } | { client: SupabaseClient; target: User };

// Every action passes through here: caller must be admin, target must exist,
// and neither yourself nor another admin can be touched.
async function guard(targetId: string): Promise<Guard> {
  const admin = await getAdminUser();
  if (!admin) return { error: "Not allowed" };
  if (!targetId) return { error: "No user selected" };
  if (targetId === admin.id) return { error: "You cannot do this to your own account" };

  const client = createAdminClient();
  const { data, error } = await client.auth.admin.getUserById(targetId);
  if (error || !data.user) return { error: "User not found" };
  if (data.user.app_metadata?.role === "admin") {
    return { error: "Admin accounts are protected" };
  }
  return { client, target: data.user };
}

export async function revokeSessions(formData: FormData): Promise<Result> {
  const g = await guard(String(formData.get("id") ?? ""));
  if ("error" in g) return { error: g.error };

  const { error } = await g.client.rpc("admin_revoke_sessions", { p_user: g.target.id });
  if (error) return { error: error.message };

  revalidatePath("/dashboard/admin");
  return { ok: "Logged out of all devices" };
}

export async function setDisabled(formData: FormData): Promise<Result> {
  const g = await guard(String(formData.get("id") ?? ""));
  if ("error" in g) return { error: g.error };

  const disable = String(formData.get("disable") ?? "") === "1";
  const { error } = await g.client.auth.admin.updateUserById(g.target.id, {
    ban_duration: disable ? "876000h" : "none",
  });
  if (error) return { error: error.message };

  if (disable) await g.client.rpc("admin_revoke_sessions", { p_user: g.target.id });

  revalidatePath("/dashboard/admin");
  return { ok: disable ? "Account disabled" : "Account enabled" };
}

export async function deleteUser(formData: FormData): Promise<Result> {
  const g = await guard(String(formData.get("id") ?? ""));
  if ("error" in g) return { error: g.error };

  const typed = String(formData.get("email") ?? "").trim().toLowerCase();
  if ((g.target.email ?? "").toLowerCase() !== typed) {
    return { error: "The email you typed does not match. Nothing was deleted." };
  }

  const { error } = await g.client.auth.admin.deleteUser(g.target.id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/admin");
  return { ok: "Account deleted" };
}