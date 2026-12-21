"use client";

import { useState } from "react";
import { updateWallet, deleteWallet } from "./actions";
import { inr } from "@/lib/format";

type Wallet = { id: string; name: string; type: string; balance: number | string };

export default function WalletCard({ wallet }: { wallet: Wallet }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <form
        action={async (fd) => {
          await updateWallet(fd);
          setEditing(false);
        }}
        className="bg-white rounded-2xl shadow p-4 space-y-2"
      >
        <input type="hidden" name="id" value={wallet.id} />
        <input
          name="name"
          defaultValue={wallet.name}
          className="w-full border rounded-lg px-3 py-2"
          required
        />
        <select
          name="type"
          defaultValue={wallet.type}
          className="w-full border rounded-lg px-3 py-2"
        >
          <option value="cash">Cash</option>
          <option value="bank">Bank</option>
          <option value="savings">Savings account</option>
          <option value="other">Other</option>
        </select>
        <input
          name="balance"
          type="number"
          step="0.01"
          defaultValue={Number(wallet.balance)}
          className="w-full border rounded-lg px-3 py-2"
        />
        <div className="flex gap-2">
          <button className="bg-black text-white rounded-lg px-3 py-1 text-sm">Save</button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="border rounded-lg px-3 py-1 text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-xs uppercase text-gray-500">{wallet.type}</p>
        <p className="font-semibold">{wallet.name}</p>
        <p className="text-lg">{inr(wallet.balance)}</p>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => setEditing(true)}
          className="border rounded-lg px-3 py-1 text-sm"
        >
          Edit
        </button>
        <form
          action={deleteWallet}
          onSubmit={(e) => {
            if (!confirm(`Delete "${wallet.name}" and all its transactions?`)) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={wallet.id} />
          <button className="border border-red-300 text-red-600 rounded-lg px-3 py-1 text-sm">
            Delete
          </button>
        </form>
      </div>
    </div>
  );
}