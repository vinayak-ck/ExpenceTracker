"use client";

import { useRef, useState } from "react";
import { addContribution } from "./actions";

export default function ContributeForm({
  goalId,
  today,
}: {
  goalId: string;
  today: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(mode: "add" | "out") {
    const form = ref.current;
    if (!form || !form.reportValidity()) return;
    setBusy(true);
    setError("");
    const fd = new FormData(form);
    fd.set("mode", mode);
    const res = await addContribution(fd);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    form.reset();
  }

  return (
    <form
      ref={ref}
      onSubmit={(e) => {
        e.preventDefault();
        submit("add");
      }}
      className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-3"
    >
      <input type="hidden" name="goal_id" value={goalId} />
      <input
        name="amount"
        type="number"
        step="0.01"
        min="0"
        placeholder="Amount"
        required
        className="rounded-lg border px-3 py-2"
      />
      <input
        name="date"
        type="date"
        defaultValue={today}
        max={today}
        required
        className="rounded-lg border px-3 py-2"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => submit("add")}
          disabled={busy}
          className="flex-1 rounded-lg bg-brand py-2 text-white disabled:opacity-50"
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => submit("out")}
          disabled={busy}
          className="flex-1 rounded-lg border py-2 disabled:opacity-50"
        >
          Take out
        </button>
      </div>
      {error && <p className="text-sm text-red-600 sm:col-span-3">{error}</p>}
    </form>
  );
}