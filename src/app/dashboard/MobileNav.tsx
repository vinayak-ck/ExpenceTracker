"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, LogOut } from "lucide-react";
import { NAV, MOBILE_PRIMARY, ADMIN_NAV } from "./nav";

export default function MobileNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  const primary = NAV.filter((n) => MOBILE_PRIMARY.includes(n.href));
  const more = [...NAV, ...(isAdmin ? [ADMIN_NAV] : [])].filter(
    (n) => !MOBILE_PRIMARY.includes(n.href)
  );
  const moreActive = more.some((n) => isActive(n.href));

  const itemCls = (active: boolean) =>
    `flex w-full flex-col items-center gap-0.5 py-2 text-[11px] ${
      active ? "font-semibold text-brand" : "text-gray-500"
    }`;

  return (
    <>
      {open && (
        <>
          <button
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 bg-gray-900/30 md:hidden"
          />
          <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 rounded-2xl bg-white p-2 shadow md:hidden">
            {more.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${
                  isActive(href) ? "bg-brand-soft font-semibold text-brand" : "text-gray-700"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            ))}
            <form action="/auth/signout" method="post">
              <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-600 hover:bg-gray-100">
                <LogOut size={18} />
                Log out
              </button>
            </form>
          </div>
        </>
      )}

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-5">
          {primary.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={itemCls(isActive(href))}
              >
                <Icon size={20} strokeWidth={isActive(href) ? 2.2 : 1.8} />
                {label}
              </Link>
            </li>
          ))}
          <li>
            <button
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className={itemCls(moreActive || open)}
            >
              <Ellipsis size={20} />
              More
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}