"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Status = { ok: boolean; text: string } | null;

function StatusLine({ s }: { s: Status }) {
  if (!s) return null;
  return <p className={`text-sm ${s.ok ? "text-green-700" : "text-red-600"}`}>{s.text}</p>;
}

export default function ProfileForms({ email, name }: { email: string; name: string }) {
  const supabase = createClient();
  const router = useRouter();

  const [nameVal, setNameVal] = useState(name);
  const [newEmail, setNewEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState("");
  const [sName, setSName] = useState<Status>(null);
  const [sEmail, setSEmail] = useState<Status>(null);
  const [sPw, setSPw] = useState<Status>(null);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setBusy("name");
    const { error } = await supabase.auth.updateUser({ data: { full_name: nameVal.trim() } });
    setBusy("");
    setSName(error ? { ok: false, text: error.message } : { ok: true, text: "Name saved" });
    if (!error) router.refresh();
  }

  async function saveEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy("email");
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    setBusy("");
    setSEmail(
      error
        ? { ok: false, text: error.message }
        : {
            ok: true,
            text: "Email change requested. If you get a confirmation mail, open the link in it.",
          }
    );
    if (!error) setNewEmail("");
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) {
      setSPw({ ok: false, text: "Use at least 8 characters" });
      return;
    }
    if (pw !== pw2) {
      setSPw({ ok: false, text: "Passwords do not match" });
      return;
    }
    setBusy("pw");
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy("");
    setSPw(error ? { ok: false, text: error.message } : { ok: true, text: "Password changed" });
    if (!error) {
      setPw("");
      setPw2("");
    }
  }

  const box = "bg-white rounded-2xl shadow p-4 space-y-2";
  const input = "w-full border rounded-lg px-3 py-2";
  const btn = "bg-black text-white rounded-lg px-4 py-2 disabled:opacity-50";

  return (
    <div className="space-y-4">
      <form onSubmit={saveName} className={box}>
        <h2 className="font-semibold">Name</h2>
        <input
          value={nameVal}
          onChange={(e) => setNameVal(e.target.value)}
          placeholder="Your name"
          className={input}
          maxLength={60}
        />
        <button disabled={busy === "name"} className={btn}>
          {busy === "name" ? "Saving..." : "Save name"}
        </button>
        <StatusLine s={sName} />
      </form>

      <form onSubmit={saveEmail} className={box}>
        <h2 className="font-semibold">Email</h2>
        <p className="text-sm text-gray-600">Current: {email}</p>
        <input
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="New email"
          className={input}
          required
        />
        <button disabled={busy === "email"} className={btn}>
          {busy === "email" ? "Saving..." : "Change email"}
        </button>
        <StatusLine s={sEmail} />
      </form>

      <form onSubmit={savePassword} className={box}>
        <h2 className="font-semibold">Password</h2>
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
        <button disabled={busy === "pw"} className={btn}>
          {busy === "pw" ? "Saving..." : "Change password"}
        </button>
        <StatusLine s={sPw} />
      </form>
    </div>
  );
}