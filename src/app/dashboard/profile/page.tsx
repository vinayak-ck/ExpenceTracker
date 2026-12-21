import { createClient } from "@/lib/supabase/server";
import ProfileForms from "./ProfileForms";
import CategoryManager from "./CategoryManager";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, type")
    .order("name");

  const name = (user?.user_metadata?.full_name as string | undefined) ?? "";

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold">Profile</h1>

      <ProfileForms email={user?.email ?? ""} name={name} />

      <CategoryManager categories={categories ?? []} />

      <div className="bg-white rounded-2xl shadow p-4 space-y-2">
        <h2 className="font-semibold">Backup</h2>
        <p className="text-sm text-gray-600">
          Download all your wallets, transactions, loans and investments as one file.
        </p>
        <a
          href="/api/export"
          className="inline-block bg-black text-white rounded-lg px-4 py-2"
        >
          Download backup (JSON)
        </a>
      </div>
    </div>
  );
}