import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import ForgotForm from "./ForgotForm";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;

  return (
    <AuthShell title="Reset your password">
      {sp.error && (
        <p className="mb-4 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-600">
          That link is invalid or has expired. Request a new one below.
        </p>
      )}
      <ForgotForm />
      <p className="mt-6 text-sm">
        <Link href="/login" className="text-blue-600 underline">
          Back to log in
        </Link>
      </p>
    </AuthShell>
  );
}