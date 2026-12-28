import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Brand from "@/components/Brand";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";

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
    "You";
  const initial = name.slice(0, 1).toUpperCase();
  const isAdmin = user.app_metadata?.role === "admin";

  return (
    <div className="min-h-screen">
      <Sidebar name={name} email={user.email ?? ""} isAdmin={isAdmin} />

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-white/90 px-4 backdrop-blur md:hidden">
        <Brand />
        <Link
          href="/dashboard/profile"
          aria-label="Profile"
          className="grid h-8 w-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white"
        >
          {initial}
        </Link>
      </header>

      <div className="md:pl-60">
        <main className="mx-auto max-w-5xl px-4 py-5 pb-28 md:px-8 md:py-8 md:pb-10">
          {children}
        </main>
      </div>

      <MobileNav isAdmin={isAdmin} />
    </div>
  );
}