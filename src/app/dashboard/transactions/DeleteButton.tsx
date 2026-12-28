"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteTransaction, deleteTransfer } from "./actions";

export default function DeleteButton({
  id,
  kind = "transaction",
}: {
  id: string;
  kind?: "transaction" | "transfer";
}) {
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text =
      kind === "transfer"
        ? "Delete this transfer? Both wallet balances go back to what they were."
        : "Delete this transaction? The wallet balance will be reversed. If it came from an investment (SIP, top-up or withdrawal), that investment entry is undone too.";
    if (!confirm(text)) return;

    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const res: { error?: string; note?: string } =
      kind === "transfer" ? await deleteTransfer(fd) : await deleteTransaction(fd);
    setBusy(false);
    if (res.error) alert(res.error);
    else if (res.note) alert(res.note);
  }

  return (
    <form onSubmit={onSubmit}>
      <input type="hidden" name="id" value={id} />
      <button
        aria-label={kind === "transfer" ? "Delete transfer" : "Delete transaction"}
        title="Delete"
        disabled={busy}
        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600 disabled:opacity-50"
      >
        <Trash2 size={16} />
      </button>
    </form>
  );
}