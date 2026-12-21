"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetForm() {
  const supabase = createClient();
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (pw.length < 8) {
      setError("Use at least 8 characters");
      return;
    }
    if (pw !== pw2) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  const input = "w-full border rounded-lg px-3 py-2";

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        type="password"
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        placeholder="New password (min 8 characters)"
        className={input}
        required
      />
      <input
        type="password"
        value={pw2}
        onChange={(e) => setPw2(e.target.value)}
        placeholder="Repeat new password"
        className={input}
        required
      />
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button
        disabled={loading}
        className="w-full bg-black text-white rounded-lg py-2 disabled:opacity-50"
      >
        {loading ? "Saving..." : "Save password"}
      </button>
    </form>
  );
}