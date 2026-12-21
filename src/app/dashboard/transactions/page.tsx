import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import TransactionForm from "./TransactionForm";
import DeleteButton from "./DeleteButton";

type Txn = {
  id: string;
  type: string;
  amount: number | string;
  note: string | null;
  txn_date: string;
  wallets: { name: string } | null;
  categories: { name: string } | null;
};

export default async function TransactionsPage() {
  const supabase = await createClient();

  const [{ data: wallets }, { data: categories }, { data: txnsRaw }] =
    await Promise.all([
      supabase.from("wallets").select("id, name").order("created_at"),
      supabase.from("categories").select("id, name, type").order("name"),
      supabase
        .from("transactions")
        .select("id, type, amount, note, txn_date, wallets(name), categories(name)")
        .order("txn_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const txns = (txnsRaw ?? []) as unknown as Txn[];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Transactions</h1>

      <TransactionForm wallets={wallets ?? []} categories={categories ?? []} />

      <div className="bg-white rounded-2xl shadow divide-y">
        {txns.map((t) => (
          <div key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">
                {t.categories?.name ?? "Uncategorised"}
                <span className="text-gray-500 font-normal"> · {t.wallets?.name}</span>
              </p>
              <p className="text-xs text-gray-500">
                {t.txn_date}
                {t.note ? ` · ${t.note}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <p
                className={`font-semibold ${
                  t.type === "income" ? "text-green-600" : "text-red-600"
                }`}
              >
                {t.type === "income" ? "+" : "-"}
                {inr(t.amount)}
              </p>
              <DeleteButton id={t.id} />
            </div>
          </div>
        ))}
        {txns.length === 0 && (
          <p className="p-4 text-gray-500">No transactions yet.</p>
        )}
      </div>
    </div>
  );
}