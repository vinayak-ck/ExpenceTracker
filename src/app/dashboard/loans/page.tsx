import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import { addLoan } from "./actions";
import LoanButtons from "./LoanButtons";

type Loan = {
  id: string;
  person: string;
  amount: number | string;
  direction: string;
  status: string;
  loan_date: string;
  returned_date: string | null;
};

export default async function LoansPage() {
  const supabase = await createClient();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const [{ data: wallets }, { data: loansRaw }] = await Promise.all([
    supabase.from("wallets").select("id, name").order("created_at"),
    supabase
      .from("loans")
      .select("id, person, amount, direction, status, loan_date, returned_date")
      .order("status", { ascending: false })
      .order("loan_date", { ascending: false }),
  ]);

  const loans = (loansRaw ?? []) as Loan[];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Loans</h1>

      {(wallets ?? []).length === 0 ? (
        <p className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
          Create a wallet first in the Wallets tab.
        </p>
      ) : (
        <form
          action={addLoan}
          className="bg-white rounded-2xl shadow p-4 grid grid-cols-1 sm:grid-cols-2 gap-2"
        >
          <input
            name="person"
            placeholder="Person name"
            className="border rounded-lg px-3 py-2"
            required
          />
          <input
            name="amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="Amount"
            className="border rounded-lg px-3 py-2"
            required
          />
          <select name="direction" className="border rounded-lg px-3 py-2" defaultValue="lent">
            <option value="lent">I gave (lent)</option>
            <option value="borrowed">I took (borrowed)</option>
          </select>
          <select name="wallet_id" className="border rounded-lg px-3 py-2" defaultValue="" required>
            <option value="" disabled>
              Wallet
            </option>
            {(wallets ?? []).map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <input
            name="date"
            type="date"
            defaultValue={today}
            className="border rounded-lg px-3 py-2 sm:col-span-2"
            required
          />
          <button className="bg-black text-white rounded-lg py-2 sm:col-span-2">
            Add loan
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl shadow divide-y">
        {loans.map((l) => (
          <div key={l.id} className="p-4 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="font-medium">
                {l.person}{" "}
                <span className="text-xs text-gray-500 font-normal">
                  · {l.direction === "lent" ? "I lent" : "I borrowed"}
                </span>
              </p>
              <p className="text-xs text-gray-500">
                {l.loan_date}
                {l.status === "returned" && l.returned_date
                  ? ` · returned ${l.returned_date}`
                  : ""}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <p className="font-semibold">{inr(l.amount)}</p>
              <span
                className={`text-xs rounded-full px-2 py-1 ${
                  l.status === "open"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-green-100 text-green-800"
                }`}
              >
                {l.status}
              </span>
              <LoanButtons id={l.id} status={l.status} direction={l.direction} />
            </div>
          </div>
        ))}
        {loans.length === 0 && <p className="p-4 text-gray-500">No loans yet.</p>}
      </div>
    </div>
  );
}