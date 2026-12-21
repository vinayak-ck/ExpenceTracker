import Link from "next/link";
import ForgotForm from "./ForgotForm";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow p-6 space-y-3">
        <h1 className="text-2xl font-bold text-center">Forgot password</h1>
        {sp.error && (
          <p className="text-red-600 text-sm">
            That link is invalid or has expired. Request a new one below.
          </p>
        )}
        <ForgotForm />
        <p className="text-sm text-center">
          <Link href="/login" className="underline">
            Back to log in
          </Link>
        </p>
      </div>
    </main>
  );
}