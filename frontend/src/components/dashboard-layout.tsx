"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  Users,
  Store,
  LayoutDashboard,
  Layers,
  UserPlus,
  Wallet,
  History,
  CreditCard,
  TrendingUp,
  ArrowLeft,
  Bell,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

type Role = "admin" | "beneficiary" | "merchant";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

const roleNav: Record<Role, NavItem[]> = {
  admin: [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { name: "Welfare Schemes", href: "/admin#schemes", icon: Layers },
    { name: "Beneficiaries", href: "/admin#beneficiaries", icon: Users },
    { name: "Merchants", href: "/admin#merchants", icon: Store },
    { name: "Allocate Funds", href: "/admin#allocate", icon: Wallet },
  ],
  beneficiary: [
    { name: "My Funds", href: "/beneficiary", icon: Wallet },
    { name: "Transaction History", href: "/beneficiary#history", icon: History },
  ],
  merchant: [
    { name: "Earnings", href: "/merchant", icon: TrendingUp },
    { name: "Claim Funds", href: "/merchant#claim", icon: CreditCard },
    { name: "Payment History", href: "/merchant#history", icon: History },
  ],
};

const roleLabels: Record<Role, { title: string; icon: React.ElementType; color: string }> = {
  admin: { title: "Admin Dashboard", icon: ShieldCheck, color: "text-primary" },
  beneficiary: { title: "Beneficiary Portal", icon: Users, color: "text-blue-500" },
  merchant: { title: "Merchant Hub", icon: Store, color: "text-emerald-500" },
};

interface DashboardLayoutProps {
  children: React.ReactNode;
  role?: Role;
}

export default function DashboardLayout({ children, role }: DashboardLayoutProps) {
  const pathname = usePathname();

  // Infer role from pathname if not provided
  const inferredRole: Role =
    role ??
    (pathname.startsWith("/admin")
      ? "admin"
      : pathname.startsWith("/beneficiary")
      ? "beneficiary"
      : pathname.startsWith("/merchant")
      ? "merchant"
      : "admin");

  const navItems = roleNav[inferredRole];
  const { title, icon: RoleIcon, color } = roleLabels[inferredRole];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-muted/30 flex flex-col shrink-0 border-primary/20">
        {/* Logo */}
        <div className="p-6 border-b border-primary/20">
          <Link href="/" className="flex items-center space-x-3">
            <img src="/icon.png" alt="FundChain Logo" className="w-8 h-8 object-contain rounded-none" />
            <span className="text-2xl font-bold tracking-tight font-cursive text-primary">FundChain</span>
          </Link>
          {/* Role badge */}
          <div className={cn("flex items-center space-x-2 mt-4 px-1", color)}>
            <RoleIcon className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">{title}</span>
          </div>
        </div>

        {/* Role-specific nav */}
        <nav className="flex-grow px-4 pt-4 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href.split("#")[0];
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <Separator className="my-4 opacity-50" />

          {/* Back to portal */}
          <Link
            href="/dashboard"
            className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Switch Role</span>
          </Link>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t mt-auto">
          <Link href="/">
            <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-destructive">
              <LogOut className="w-4 h-4 mr-2" />
              Exit Portal
            </Button>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b flex items-center justify-between px-8 bg-background/50 backdrop-blur-sm shrink-0">
          <div className="flex items-center space-x-3">
            <RoleIcon className={cn("w-5 h-5", color)} />
            <h2 className="text-lg font-semibold">{title}</h2>
          </div>

          <div className="flex items-center space-x-4">
            <Button variant="outline" size="icon" className="rounded-full">
              <Bell className="w-4 h-4" />
            </Button>
            <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-grow overflow-y-auto p-8 bg-muted/10">
          <div className="max-w-6xl mx-auto">{children}</div>
        </div>
      </main>
    </div>
  );
}
