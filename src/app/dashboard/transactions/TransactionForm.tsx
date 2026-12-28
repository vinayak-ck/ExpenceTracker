"use client";

import { useRef, useState } from "react";
import { addTransaction, addTransfer } from "./actions";

type Wallet = { id: string; name: string };
type Category = { id: string; name: string; type: string };
type Kind = "expense" | "income" | "transfer";

const TABS: { key: Kind; label: string; on: string }[] = [
  { key: "expense", label: "Expense", on: "bg-red-600 text-white" },
  { key: "income", label: "Income", on: "bg-green-600 text-white" },
  { key: "transfer", label: "Transfer", on: "bg-brand text-white" },
];

export default function TransactionForm({
  wallets,
  categories,
}: {
  wallets: Wallet[];
  categories: Category[];
}) {
  const [kind, setKind] = useState<Kind>("expense");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const cats = categories.filter((c) => c.type === kind);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);

    if (kind === "transfer" && fd.get("from_wallet_id") === fd.get("to_wallet_id")) {
      setError("Choose two different wallets");
      return;
    }

    setLoading(true);
    const res = kind === "transfer" ? await addTransfer(fd) : await addTransaction(fd);
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    formRef.current?.reset();
  }

  if (wallets.length === 0) {
    return (
      <p className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4">
        Create a wallet first in the Wallets tab.
      </p>
    );
  }

  const field = "rounded-lg border px-3 py-2";

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="space-y-3 rounded-2xl bg-white p-4 shadow"
    >
      <input type="hidden" name="type" value={kind === "transfer" ? "" : kind} />

      <div className="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setKind(t.key);
              setError("");
            }}
            className={`rounded-md py-2 text-sm ${
              kind === t.key ? `${t.on} font-semibold` : "text-gray-600"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {kind === "transfer" && wallets.length < 2 ? (
        <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
          You need at least two wallets to transfer money. Add another one in the Wallets tab.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="Amount"
              className={field}
              required
            />
            <input name="date" type="date" defaultValue={today} className={field} required />

            {kind === "transfer" ? (
              <>
                <select name="from_wallet_id" className={field} defaultValue="" required>
                  <option value="" disabled>
                    From wallet
                  </option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                <select name="to_wallet_id" className={field} defaultValue="" required>
                  <option value="" disabled>
                    To wallet
                  </option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <select
                  key={kind}
                  name="category_id"
                  className={field}
                  defaultValue=""
                  required
                >
                  <option value="" disabled>
                    {kind === "expense" ? "Expense type" : "Income source"}
                  </option>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select name="wallet_id" className={field} defaultValue="" required>
                  <option value="" disabled>
                    Wallet
                  </option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <input
            name="note"
            placeholder="Note (optional)"
            className={`w-full ${field}`}
          />

          {kind === "transfer" && (
            <p className="text-xs text-gray-500">
              A transfer only moves money between your wallets. It is not counted as income or
              expense.
            </p>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-brand py-2 text-white disabled:opacity-50"
          >
            {loading ? "Saving..." : kind === "transfer" ? "Move money" : "Add transaction"}
          </button>
        </>
      )}
    </form>
  );
}