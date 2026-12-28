"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import Brand from "@/components/Brand";
import { NAV, ADMIN_NAV } from "./nav";

export default function Sidebar({
  name,
  email,
  isAdmin = false,
}: {
  name: string;
  email: string;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r bg-white md:flex">
      <div className="px-5 pt-6 pb-5">
        <Brand />
      </div>

      <nav className="flex-1 space-y-0.5 px-3" aria-label="Main">
        {(isAdmin ? [...NAV, ADMIN_NAV] : NAV).map(({ href, label, icon: Icon }) => {
          const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                active
                  ? "bg-brand-soft font-semibold text-brand"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-gray-500">{email}</p>
        <form action="/auth/signout" method="post" className="mt-3">
          <button className="flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm">
            <LogOut size={16} />
            Log out
          </button>
        </form>
      </div>
    </aside>
  );
}