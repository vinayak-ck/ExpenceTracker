"use client";

import { useState } from "react";
import { withdrawInvestment } from "./actions";
import { inr } from "@/lib/format";

type Wallet = { id: string; name: string };

export default function WithdrawBlock({
  id,
  invested,
  value,
  realized,
  today,
  wallets,
}: {
  id: string;
  invested: number;
  value: number;
  realized: number;
  today: string;
  wallets: Wallet[];
}) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const amt = Number(amount);
  const valid = Number.isFinite(amt) && amt > 0 && value > 0;
  const fraction = valid ? Math.min(amt / value, 1) : 0;
  const costRemoved = invested * fraction;
  const gain = valid ? amt - costRemoved : 0;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!confirm("Withdraw this amount? This updates the investment and your wallet.")) return;
    setError("");
    setLoading(true);
    const res = await withdrawInvestment(new FormData(e.currentTarget));
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setAmount("");
  }

  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-sm text-blue-600">Withdraw / sell</summary>

      {realized !== 0 && (
        <p className="text-xs text-gray-600 mt-2">
          Realized so far:{" "}
          <b className={realized >= 0 ? "text-green-600" : "text-red-600"}>{inr(realized)}</b>
        </p>
      )}

      {value <= 0 ? (
        <p className="text-sm text-gray-500 mt-2">Nothing left to withdraw.</p>
      ) : (
        <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
          <input type="hidden" name="id" value={id} />
          <div className="flex gap-2">
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount you receive"
              className="w-full border rounded-lg px-3 py-2"
              required
            />
            <button
              type="button"
              onClick={() => setAmount(String(value))}
              className="border rounded-lg px-2 text-xs whitespace-nowrap"
            >
              All
            </button>
          </div>
          <input
            name="date"
            type="date"
            defaultValue={today}
            max={today}
            className="border rounded-lg px-3 py-2"
            required
          />
          <select name="wallet_id" defaultValue="" className="border rounded-lg px-3 py-2">
            <option value="">Credit to wallet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm sm:col-span-3">
            <input type="checkbox" name="credit" defaultChecked />
            Add this money to the wallet (untick if it went somewhere else)
          </label>

          {valid && (
            <p className="text-xs text-gray-600 sm:col-span-3">
              Cost removed {inr(costRemoved)} · Realized {gain >= 0 ? "profit" : "loss"}{" "}
              <b className={gain >= 0 ? "text-green-600" : "text-red-600"}>
                {inr(Math.abs(gain))}
              </b>
            </p>
          )}
          {error && <p className="text-red-600 text-sm sm:col-span-3">{error}</p>}

          <button
            disabled={loading}
            className="bg-black text-white rounded-lg py-2 sm:col-span-3 disabled:opacity-50"
          >
            {loading ? "Saving..." : "Withdraw"}
          </button>
        </form>
      )}
    </details>
  );
}