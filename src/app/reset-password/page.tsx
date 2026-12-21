import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { createClient } from "@/lib/supabase/server";
import ResetForm from "./ResetForm";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <AuthShell title="Set a new password">
      {user ? (
        <ResetForm />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-600">This reset link is invalid or has expired.</p>
          <Link href="/forgot-password" className="text-sm text-blue-600 underline">
            Request a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}