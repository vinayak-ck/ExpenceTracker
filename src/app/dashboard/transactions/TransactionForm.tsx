"use client";

import { useRef, useState } from "react";
import { addTransaction } from "./actions";

type Wallet = { id: string; name: string };
type Category = { id: string; name: string; type: string };

export default function TransactionForm({
  wallets,
  categories,
}: {
  wallets: Wallet[];
  categories: Category[];
}) {
  const [type, setType] = useState<"income" | "expense">("expense");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const today = new Date().toLocaleDateString("en-CA");

  const cats = categories.filter((c) => c.type === type);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await addTransaction(new FormData(e.currentTarget));
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    formRef.current?.reset();
    setType("expense");
  }

  if (wallets.length === 0) {
    return (
      <p className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
        Create a wallet first in the Wallets tab.
      </p>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="bg-white rounded-2xl shadow p-4 space-y-3"
    >
      <input type="hidden" name="type" value={type} />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setType("expense")}
          className={`rounded-lg py-2 border ${
            type === "expense" ? "bg-red-600 text-white border-red-600" : ""
          }`}
        >
          Expense
        </button>
        <button
          type="button"
          onClick={() => setType("income")}
          className={`rounded-lg py-2 border ${
            type === "income" ? "bg-green-600 text-white border-green-600" : ""
          }`}
        >
          Income
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0"
          placeholder="Amount"
          className="border rounded-lg px-3 py-2"
          required
        />
        <input
          name="date"
          type="date"
          defaultValue={today}
          className="border rounded-lg px-3 py-2"
          required
        />
        <select
          key={type}
          name="category_id"
          className="border rounded-lg px-3 py-2"
          defaultValue=""
          required
        >
          <option value="" disabled>
            {type === "expense" ? "Expense type" : "Income source"}
          </option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="wallet_id"
          className="border rounded-lg px-3 py-2"
          defaultValue=""
          required
        >
          <option value="" disabled>
            Wallet
          </option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      <input
        name="note"
        placeholder="Note (optional)"
        className="w-full border rounded-lg px-3 py-2"
      />

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <button
        disabled={loading}
        className="w-full bg-black text-white rounded-lg py-2 disabled:opacity-50"
      >
        {loading ? "Saving..." : "Add transaction"}
      </button>
    </form>
  );
}