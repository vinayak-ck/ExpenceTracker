import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ResetForm from "./ResetForm";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow p-6 space-y-3">
        <h1 className="text-2xl font-bold text-center">Set a new password</h1>
        {user ? (
          <ResetForm />
        ) : (
          <>
            <p className="text-sm text-gray-600">
              This reset link is invalid or has expired.
            </p>
            <Link href="/forgot-password" className="underline text-sm">
              Request a new link
            </Link>
          </>
        )}
      </div>
    </main>
  );
}