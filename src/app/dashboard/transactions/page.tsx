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
  created_at: string;
  wallets: { name: string } | null;
  categories: { name: string } | null;
};

type Transfer = {
  id: string;
  amount: number | string;
  note: string | null;
  transfer_date: string;
  created_at: string;
  from_wallet_id: string;
  to_wallet_id: string;
};

type Item =
  | { kind: "txn"; id: string; date: string; created: string; t: Txn }
  | { kind: "transfer"; id: string; date: string; created: string; tr: Transfer };

const DAY = 86400000;
const LIMIT = 50;

export default async function TransactionsPage() {
  const supabase = await createClient();

  const [{ data: wallets }, { data: categories }, { data: txnsRaw }, { data: transfersRaw }] =
    await Promise.all([
      supabase.from("wallets").select("id, name").order("created_at"),
      supabase.from("categories").select("id, name, type").order("name"),
      supabase
        .from("transactions")
        .select("id, type, amount, note, txn_date, created_at, wallets(name), categories(name)")
        .order("txn_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      supabase
        .from("transfers")
        .select("id, amount, note, transfer_date, created_at, from_wallet_id, to_wallet_id")
        .order("transfer_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(LIMIT),
    ]);

  const txns = (txnsRaw ?? []) as unknown as Txn[];
  const transfers = (transfersRaw ?? []) as Transfer[];
  const nameOf = new Map((wallets ?? []).map((w) => [w.id, w.name]));

  const items: Item[] = [
    ...txns.map((t): Item => ({ kind: "txn", id: t.id, date: t.txn_date, created: t.created_at, t })),
    ...transfers.map(
      (tr): Item => ({
        kind: "transfer",
        id: tr.id,
        date: tr.transfer_date,
        created: tr.created_at,
        tr,
      })
    ),
  ]
    .sort((a, b) =>
      a.date === b.date ? (a.created < b.created ? 1 : -1) : a.date < b.date ? 1 : -1
    )
    .slice(0, LIMIT);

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

  const groups = new Map<string, Item[]>();
  for (const it of items) {
    const list = groups.get(it.date) ?? [];
    list.push(it);
    groups.set(it.date, list);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl sm:text-3xl">Transactions</h1>

      <TransactionForm wallets={wallets ?? []} categories={categories ?? []} />

      {items.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-gray-500 shadow">
          Nothing here yet. Add your first transaction above.
        </p>
      ) : (
        <div className="space-y-5">
          {Array.from(groups, ([date, list]) => (
            <section key={date}>
              <h2 className="mb-1.5 px-1 text-sm font-medium text-gray-500">{dayLabel(date)}</h2>
              <ul className="divide-y rounded-2xl bg-white shadow">
                {list.map((it) =>
                  it.kind === "txn" ? (
                    <li key={it.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          {it.t.categories?.name ?? "Uncategorised"}
                        </p>
                        <p className="truncate text-sm text-gray-500">
                          {it.t.wallets?.name}
                          {it.t.note ? `, ${it.t.note}` : ""}
                        </p>
                      </div>
                      <p
                        className={`font-semibold whitespace-nowrap ${
                          it.t.type === "income" ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {it.t.type === "income" ? "+" : "-"}
                        {inr(it.t.amount)}
                      </p>
                      <DeleteButton id={it.id} />
                    </li>
                  ) : (
                    <li key={it.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">Transfer</p>
                        <p className="truncate text-sm text-gray-500">
                          {nameOf.get(it.tr.from_wallet_id) ?? "Deleted wallet"} to{" "}
                          {nameOf.get(it.tr.to_wallet_id) ?? "Deleted wallet"}
                          {it.tr.note ? `, ${it.tr.note}` : ""}
                        </p>
                      </div>
                      <p className="font-semibold whitespace-nowrap text-blue-600">
                        {inr(it.tr.amount)}
                      </p>
                      <DeleteButton id={it.id} kind="transfer" />
                    </li>
                  )
                )}
              </ul>
            </section>
          ))}
          {items.length === LIMIT && (
            <p className="text-center text-sm text-gray-500">
              Showing the latest {LIMIT} entries. Use Reports for older transactions.
            </p>
          )}
        </div>
      )}
    </div>
  );
}