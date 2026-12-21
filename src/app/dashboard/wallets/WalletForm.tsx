"use client";

import { useRef, useState } from "react";
import { createWallet } from "./actions";

export default function WalletForm() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await createWallet(new FormData(e.currentTarget));
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    formRef.current?.reset();
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="bg-white rounded-2xl shadow p-4 grid grid-cols-1 sm:grid-cols-4 gap-2"
    >
      <input
        name="name"
        placeholder="Wallet name (e.g. SBI Bank)"
        className="border rounded-lg px-3 py-2 sm:col-span-2"
        required
      />
      <select name="type" className="border rounded-lg px-3 py-2" defaultValue="bank">
        <option value="cash">Cash</option>
        <option value="bank">Bank</option>
        <option value="savings">Savings account</option>
        <option value="other">Other</option>
      </select>
      <input
        name="balance"
        type="number"
        step="0.01"
        placeholder="Opening balance"
        defaultValue={0}
        className="border rounded-lg px-3 py-2"
      />
      {error && <p className="text-red-600 text-sm sm:col-span-4">{error}</p>}
      <button
        disabled={loading}
        className="bg-black text-white rounded-lg py-2 sm:col-span-4 disabled:opacity-50"
      >
        {loading ? "Creating..." : "Create wallet"}
      </button>
    </form>
  );
}