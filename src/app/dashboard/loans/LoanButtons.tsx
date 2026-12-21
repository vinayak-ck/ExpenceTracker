"use client";

import { returnLoan, deleteLoan } from "./actions";

export default function LoanButtons({
  id,
  status,
  direction,
}: {
  id: string;
  status: string;
  direction: string;
}) {
  return (
    <div className="flex gap-2">
      {status === "open" && (
        <form
          action={returnLoan}
          onSubmit={(e) => {
            if (!confirm("Mark as returned? The wallet balance will be updated.")) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={id} />
          <button className="border rounded-lg px-2 py-1 text-sm">
            {direction === "lent" ? "Got it back" : "I paid back"}
          </button>
        </form>
      )}
      <form
        action={deleteLoan}
        onSubmit={(e) => {
          if (!confirm("Delete this loan record?")) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <button className="border border-red-300 text-red-600 rounded-lg px-2 py-1 text-sm">
          Delete
        </button>
      </form>
    </div>
  );
}