"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotForm() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p className="text-green-700 text-sm">
        If an account exists for that email, a reset link is on its way. Check your inbox
        and spam folder.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm text-gray-600">
        Enter your account email and we will send you a link to set a new password.
      </p>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        className="w-full border rounded-lg px-3 py-2"
        required
      />
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button
        disabled={loading}
        className="w-full bg-black text-white rounded-lg py-2 disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send reset link"}
      </button>
    </form>
  );
}