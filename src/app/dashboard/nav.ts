import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Gauge,
  PiggyBank,
  TrendingUp,
  HandCoins,
  FileText,
  UserRound,
  ShieldCheck,
} from "lucide-react";

export const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/wallets", label: "Wallets", icon: Wallet },
  { href: "/dashboard/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/dashboard/budgets", label: "Budgets", icon: Gauge },
  { href: "/dashboard/goals", label: "Goals", icon: PiggyBank },
  { href: "/dashboard/investments", label: "Investments", icon: TrendingUp },
  { href: "/dashboard/loans", label: "Loans", icon: HandCoins },
  { href: "/dashboard/reports", label: "Reports", icon: FileText },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

export const ADMIN_NAV = { href: "/dashboard/admin", label: "Admin", icon: ShieldCheck };

// the four tabs shown in the phone's bottom bar; the rest go under "More"
export const MOBILE_PRIMARY = [
  "/dashboard",
  "/dashboard/wallets",
  "/dashboard/transactions",
  "/dashboard/investments",
];