"use client";

import { deleteInvestment } from "./actions";

export default function DeleteInvButton({ id }: { id: string }) {
  return (
    <form
      action={deleteInvestment}
      onSubmit={(e) => {
        if (
          !confirm(
            "Delete this investment and its history? Past expense transactions stay."
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="border border-red-300 text-red-600 rounded-lg px-2 py-1 text-sm">
        Delete
      </button>
    </form>
  );
}