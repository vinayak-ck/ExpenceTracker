import { createClient } from "@/lib/supabase/server";
import WalletForm from "./WalletForm";
import WalletCard from "./WalletCard";
import { inr } from "@/lib/format";

export default async function WalletsPage() {
  const supabase = await createClient();
  const { data: wallets, error } = await supabase
    .from("wallets")
    .select("*")
    .order("created_at");

  const total = (wallets ?? []).reduce((s, w) => s + Number(w.balance), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-bold">Wallets</h1>
        <p className="text-sm text-gray-600">
          Total: <b>{inr(total)}</b>
        </p>
      </div>

      {error && <p className="text-red-600 text-sm">Load error: {error.message}</p>}

      <WalletForm />

      <div className="space-y-3">
        {(wallets ?? []).map((w) => (
          <WalletCard key={w.id} wallet={w} />
        ))}
        {(wallets ?? []).length === 0 && (
          <p className="text-gray-500">No wallets yet. Create your first one above.</p>
        )}
      </div>
    </div>
  );
}