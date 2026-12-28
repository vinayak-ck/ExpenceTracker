import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import UserActions from "./UserActions";

type Row = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  last_sign_in_at: string | null;
  last_active_at: string | null;
  banned_until: string | null;
  is_admin: boolean;
  wallets: number;
  transactions: number;
  investments: number;
  sessions: number;
};

const HOUR = 3600000;
const DAY = 24 * HOUR;

function ago(iso: string | null) {
  if (!iso) return "never";
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

export default async function AdminPage() {
  const me = await requireAdmin();

  const { data, error } = await createAdminClient().rpc("admin_list_users");
  const users = (data ?? []) as Row[];

  const now = Date.now();
  const age = (iso: string | null) => (iso ? now - new Date(iso).getTime() : Infinity);
  const isDisabled = (u: Row) => !!u.banned_until && new Date(u.banned_until).getTime() > now;

  const online = users.filter((u) => age(u.last_active_at) <= HOUR).length;
  const active24 = users.filter((u) => age(u.last_active_at) <= DAY).length;
  const new7 = users.filter((u) => age(u.created_at) <= 7 * DAY).length;
  const disabledCount = users.filter(isDisabled).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl">Admin</h1>
        <p className="text-sm text-gray-500">
          Accounts and usage. You see counts only, never anyone&apos;s amounts or transactions.
        </p>
      </div>

      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-600">
          Could not load users. Run the admin SQL from this sprint first. ({error.message})
        </p>
      )}

      <div className="overflow-hidden rounded-2xl bg-white shadow">
        <div className="grid grid-cols-2 gap-px bg-gray-200 md:grid-cols-5">
          {[
            ["Accounts", users.length],
            ["Online now", online],
            ["Active in 24 hours", active24],
            ["Joined in 7 days", new7],
            ["Disabled", disabledCount],
          ].map(([label, value]) => (
            <div key={label as string} className="bg-white p-4">
              <p className="text-sm text-gray-500">{label}</p>
              <p className="figure mt-0.5 text-2xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <ul className="divide-y rounded-2xl bg-white shadow">
        {users.map((u) => {
          const live = age(u.last_active_at) <= HOUR;
          const disabled = isDisabled(u);
          const protectedRow = u.is_admin || u.id === me.id;
          return (
            <li key={u.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium break-words">
                    {u.full_name || u.email.split("@")[0]}
                    {u.id === me.id && (
                      <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">
                        You
                      </span>
                    )}
                    {u.is_admin && u.id !== me.id && (
                      <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-800">
                        Admin
                      </span>
                    )}
                    {disabled && (
                      <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">
                        Disabled
                      </span>
                    )}
                  </p>
                  <p className="text-sm break-all text-gray-500">{u.email}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${
                    live ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${live ? "bg-green-600" : "bg-gray-400"}`}
                  />
                  {live ? "Online" : `Active ${ago(u.last_active_at)}`}
                </span>
              </div>

              <p className="text-sm text-gray-600">
                Joined {fmtDate(u.created_at)}. Last sign-in {ago(u.last_sign_in_at)}.{" "}
                {u.sessions} {u.sessions === 1 ? "session" : "sessions"} open.
              </p>
              <p className="text-sm text-gray-600">
                {u.wallets} {u.wallets === 1 ? "wallet" : "wallets"}, {u.transactions}{" "}
                {u.transactions === 1 ? "transaction" : "transactions"}, {u.investments}{" "}
                {u.investments === 1 ? "investment" : "investments"}
              </p>

              {protectedRow ? (
                <p className="text-sm text-gray-500">Protected account</p>
              ) : (
                <UserActions id={u.id} email={u.email} disabled={disabled} />
              )}
            </li>
          );
        })}
        {users.length === 0 && !error && (
          <li className="p-6 text-center text-gray-500">No accounts yet.</li>
        )}
      </ul>

      <p className="text-xs text-gray-500">
        Online means the account refreshed its login in the last hour. The app has no live
        connection, so this is an estimate.
      </p>
    </div>
  );
}