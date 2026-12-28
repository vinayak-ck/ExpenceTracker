"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { refreshValues } from "./actions";

export default function RefreshButton({
  id,
  label = "Refresh prices",
  compact = false,
}: {
  id?: string;
  label?: string;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  async function run() {
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    if (id) fd.set("id", id);
    const res = await refreshValues(fd);
    setBusy(false);
    setMsg(
      res.error
        ? { text: res.error, error: true }
        : { text: res.message ?? "Updated.", error: false }
    );
    setTimeout(() => setMsg(null), 6000);
  }

  return (
    <div className={`flex items-center ${compact ? "gap-2" : "flex-wrap gap-3"}`}>
      <button
        type="button"
        onClick={run}
        disabled={busy}
        aria-label={compact ? "Refresh price" : undefined}
        title="Fetch the latest price"
        className={
          compact
            ? "rounded-lg border bg-white p-2 disabled:opacity-60"
            : "inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm text-white disabled:opacity-60"
        }
      >
        <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
        {!compact && (busy ? "Refreshing..." : label)}
      </button>
      {msg && (
        <p className={`text-sm ${msg.error ? "text-red-600" : "text-green-700"}`}>{msg.text}</p>
      )}
    </div>
  );
}