import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavLinks from "./NavLinks";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "";

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-white border-b">
        <div className="max-w-5xl mx-auto px-3 py-2 flex items-center gap-3">
          <NavLinks />
          <span className="hidden md:block text-sm text-gray-500 whitespace-nowrap">
            Hi, {name}
          </span>
          <form action="/auth/signout" method="post">
            <button className="border rounded-lg px-3 py-1 text-sm whitespace-nowrap">
              Log out
            </button>
          </form>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-3 sm:p-4">{children}</main>
    </div>
  );
}