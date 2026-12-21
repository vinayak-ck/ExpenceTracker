"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/wallets", label: "Wallets" },
  { href: "/dashboard/transactions", label: "Transactions" },
  { href: "/dashboard/loans", label: "Loans" },
  { href: "/dashboard/reports", label: "Reports" },
  { href: "/dashboard/investments", label: "Investments" },
  { href: "/dashboard/profile", label: "Profile" },
];

export default function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 min-w-0 flex gap-1 overflow-x-auto whitespace-nowrap text-sm font-medium">
      {LINKS.map((l) => {
        const active =
          l.href === "/dashboard" ? pathname === l.href : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`px-3 py-1.5 rounded-lg ${
              active ? "bg-black text-white" : "hover:bg-gray-100"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}