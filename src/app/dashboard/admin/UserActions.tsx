"use client";

import { useState } from "react";
import { deleteUser, revokeSessions, setDisabled } from "./actions";

type Result = { error?: string; ok?: string };

export default function UserActions({
  id,
  email,
  disabled,
}: {
  id: string;
  email: string;
  disabled: boolean;
}) {
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<Result>({});

  async function run(
    label: string,
    action: (fd: FormData) => Promise<Result>,
    extra: Record<string, string> = {}
  ) {
    setBusy(label);
    setMsg({});
    const fd = new FormData();
    fd.set("id", id);
    for (const [k, v] of Object.entries(extra)) fd.set(k, v);
    setMsg(await action(fd));
    setBusy("");
  }

  function onRevoke() {
    if (confirm(`Log ${email} out of every device?`)) run("revoke", revokeSessions);
  }

  function onToggle() {
    const text = disabled
      ? `Enable the account ${email}?`
      : `Disable ${email}? They will be logged out and cannot log in until you enable the account again.`;
    if (confirm(text)) run("toggle", setDisabled, { disable: disabled ? "0" : "1" });
  }

  function onDelete() {
    const typed = window.prompt(
      `This permanently deletes ${email} and ALL their data (wallets, transactions, loans, investments). It cannot be undone.\n\nType their email to confirm:`
    );
    if (typed === null) return;
    run("delete", deleteUser, { email: typed });
  }

  const btn = "rounded-lg border px-2.5 py-1 text-sm disabled:opacity-50";

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        <button onClick={onRevoke} disabled={!!busy} className={btn}>
          {busy === "revoke" ? "..." : "Log out everywhere"}
        </button>
        <button onClick={onToggle} disabled={!!busy} className={btn}>
          {busy === "toggle" ? "..." : disabled ? "Enable" : "Disable"}
        </button>
        <button
          onClick={onDelete}
          disabled={!!busy}
          className={`${btn} border-red-300 text-red-600`}
        >
          {busy === "delete" ? "..." : "Delete"}
        </button>
      </div>
      {msg.error && <p className="text-sm text-red-600">{msg.error}</p>}
      {msg.ok && <p className="text-sm text-green-700">{msg.ok}</p>}
    </div>
  );
}