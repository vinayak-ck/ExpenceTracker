"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteTransaction } from "./actions";

export default function DeleteButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      !confirm(
        "Delete this transaction? The wallet balance will be reversed. If it came from an investment (SIP, top-up or withdrawal), that investment entry is undone too."
      )
    ) {
      return;
    }
    setBusy(true);
    const res = await deleteTransaction(new FormData(e.currentTarget));
    setBusy(false);
    if (res.error) alert(res.error);
    else if (res.note) alert(res.note);
  }

  return (
    <form onSubmit={onSubmit}>
      <input type="hidden" name="id" value={id} />
      <button
        aria-label="Delete transaction"
        title="Delete"
        disabled={busy}
        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600 disabled:opacity-50"
      >
        <Trash2 size={16} />
      </button>
    </form>
  );
}