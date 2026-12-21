"use client";

import { useState } from "react";
import { undoEntry } from "./actions";
import { inr } from "@/lib/format";

type E = { id: string; kind: string; amount: number | string; entry_date: string };

const LABEL: Record<string, string> = {
  initial: "Already invested",
  sip: "SIP",
  lump: "Added money",
  withdraw: "Withdrawal",
};

export default function HistoryBlock({ entries }: { entries: E[] }) {
  const [busyId, setBusyId] = useState("");
  const [msg, setMsg] = useState("");
  const [all, setAll] = useState(false);

  const shown = all ? entries : entries.slice(0, 8);

  async function undo(e: E) {
    const text =
      e.kind === "withdraw"
        ? "Undo this withdrawal? The money is taken back from the wallet and the investment is restored."
        : "Remove this entry? Its wallet transaction (if any) is reversed too.";
    if (!confirm(text)) return;

    setBusyId(e.id);
    setMsg("");
    const fd = new FormData();
    fd.set("id", e.id);
    const res = await undoEntry(fd);
    setBusyId("");
    setMsg(res.error ?? res.note ?? "");
  }

  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-sm text-blue-600">
        History ({entries.length})
      </summary>

      {entries.length === 0 ? (
        <p className="text-sm text-gray-500 mt-2">No entries yet.</p>
      ) : (
        <ul className="divide-y mt-2">
          {shown.map((e) => {
            const out = e.kind === "withdraw";
            return (
              <li
                key={e.id}
                className="py-2 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-medium">{LABEL[e.kind] ?? e.kind}</p>
                  <p className="text-xs text-gray-500">{e.entry_date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className={`font-semibold ${out ? "text-red-600" : "text-green-700"}`}>
                    {out ? "-" : "+"}
                    {inr(e.amount)}
                  </p>
                  <button
                    onClick={() => undo(e)}
                    disabled={busyId === e.id}
                    className="border rounded-lg px-2 py-1 text-sm disabled:opacity-50"
                  >
                    {busyId === e.id ? "..." : "Undo"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {entries.length > 8 && (
        <button onClick={() => setAll(!all)} className="text-sm underline mt-1">
          {all ? "Show fewer" : `Show all ${entries.length}`}
        </button>
      )}

      {msg && <p className="text-sm text-amber-700 mt-2">{msg}</p>}

      <p className="text-xs text-gray-500 mt-2">
        Undo reverses the wallet transaction too and adjusts the saved values. For manual
        investments, check the current value afterwards.
      </p>
    </details>
  );
}