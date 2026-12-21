"use client";

import { useRef, useState } from "react";
import { addCategory, deleteCategory, restoreDefaultCategories } from "./actions";

type Cat = { id: string; name: string; type: string };

const PROTECTED = ["Investment / SIP", "Investment Redemption"];

export default function CategoryManager({ categories }: { categories: Cat[] }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await addCategory(new FormData(e.currentTarget));
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    formRef.current?.reset();
  }

  return (
    <div className="bg-white rounded-2xl shadow p-4 space-y-4">
      <h2 className="font-semibold">Categories</h2>

      {(["expense", "income"] as const).map((t) => (
        <div key={t}>
          <p className="text-sm font-medium mb-1 capitalize">{t} types</p>
          <div className="flex flex-wrap gap-2">
            {categories
              .filter((c) => c.type === t)
              .map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1 border rounded-full px-3 py-1 text-sm"
                >
                  {c.name}
                  {!PROTECTED.includes(c.name) && (
                    <form
                      action={deleteCategory}
                      className="inline"
                      onSubmit={(e) => {
                        if (
                          !confirm(
                            `Delete "${c.name}"? Old transactions keep their amounts but lose this label.`
                          )
                        ) {
                          e.preventDefault();
                        }
                      }}
                    >
                      <input type="hidden" name="id" value={c.id} />
                      <button aria-label={`Delete ${c.name}`} className="text-red-600 px-1">
                        ×
                      </button>
                    </form>
                  )}
                </span>
              ))}
          </div>
        </div>
      ))}

      <form ref={formRef} onSubmit={onAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <select name="type" defaultValue="expense" className="border rounded-lg px-3 py-2">
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <input
          name="name"
          placeholder="New category (e.g. Gym, Gifts)"
          className="border rounded-lg px-3 py-2 sm:col-span-2"
          required
        />
        <button
          disabled={loading}
          className="bg-black text-white rounded-lg py-2 disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add"}
        </button>
        {error && <p className="text-red-600 text-sm sm:col-span-4">{error}</p>}
      </form>
      <form action={restoreDefaultCategories}>
        <button className="border rounded-lg px-3 py-2 text-sm">
          Restore missing default categories
        </button>
      </form>
    </div>
  );
}