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

const DAY = 86400000;
const LIMIT = 50;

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
        .limit(LIMIT),
    ]);

  const txns = (txnsRaw ?? []) as unknown as Txn[];

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const yesterday = new Date(Date.parse(today) - DAY).toISOString().slice(0, 10);

  const dayLabel = (d: string) =>
    d === today
      ? "Today"
      : d === yesterday
      ? "Yesterday"
      : new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        });

  const groups = new Map<string, Txn[]>();
  for (const t of txns) {
    const list = groups.get(t.txn_date) ?? [];
    list.push(t);
    groups.set(t.txn_date, list);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl sm:text-3xl">Transactions</h1>

      <TransactionForm wallets={wallets ?? []} categories={categories ?? []} />

      {txns.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-gray-500 shadow">
          Nothing here yet. Add your first transaction above.
        </p>
      ) : (
        <div className="space-y-5">
          {Array.from(groups, ([date, items]) => (
            <section key={date}>
              <h2 className="mb-1.5 px-1 text-sm font-medium text-gray-500">{dayLabel(date)}</h2>
              <ul className="divide-y rounded-2xl bg-white shadow">
                {items.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {t.categories?.name ?? "Uncategorised"}
                      </p>
                      <p className="truncate text-sm text-gray-500">
                        {t.wallets?.name}
                        {t.note ? `, ${t.note}` : ""}
                      </p>
                    </div>
                    <p
                      className={`font-semibold whitespace-nowrap ${
                        t.type === "income" ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {inr(t.amount)}
                    </p>
                    <DeleteButton id={t.id} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {txns.length === LIMIT && (
            <p className="text-center text-sm text-gray-500">
              Showing the latest {LIMIT} transactions. Use Reports for older ones.
            </p>
          )}
        </div>
      )}
    </div>
  );
}