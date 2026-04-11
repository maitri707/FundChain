"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Store,
  ChevronRight,
  Lock,
  Wallet,
  TrendingUp,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

const roles = [
  {
    title: "Admin",
    subtitle: "Governance & Operations",
    desc: "Create welfare schemes, register beneficiaries, whitelist merchants, allocate funds, and monitor system activity.",
    icon: Lock,
    href: "/admin",
    badge: "Administrator",
    steps: ["Create Schemes", "Register Users", "Allocate Funds"],
    color: "text-primary",
    bg: "bg-primary/10",
    border: "hover:border-primary/30",
  },
  {
    title: "Beneficiary",
    subtitle: "Access & Spend Funds",
    desc: "View your allocated welfare funds, check restrictions and expiry, then spend at verified merchants.",
    icon: Users,
    href: "/beneficiary",
    badge: "Welfare Recipient",
    steps: ["View Funds", "Choose Merchant", "Confirm & Pay"],
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    border: "hover:border-blue-500/30",
  },
  {
    title: "Merchant",
    subtitle: "Receive & Claim Payments",
    desc: "Accept welfare payments from beneficiaries, track your incoming balance, and withdraw your earnings.",
    icon: Store,
    href: "/merchant",
    badge: "Verified Store",
    steps: ["Receive Payment", "Track Balance", "Claim Funds"],
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    border: "hover:border-emerald-500/30",
  },
];

export default function DashboardPage() {
  const { isConnected, address } = useAccount();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Minimal header */}
      <header className="border-b px-8 h-16 flex items-center justify-between border-primary/20 bg-background/90 backdrop-blur-md">
        <Link href="/" className="flex items-center space-x-3">
          <img src="/icon.png" alt="FundChain Logo" className="w-8 h-8 object-contain rounded-none" />
          <span className="text-2xl font-bold tracking-tight font-cursive text-primary">FundChain</span>
        </Link>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>

      {/* Content */}
      <main className="flex-grow px-8 py-16 max-w-5xl mx-auto w-full">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold tracking-tight mb-3">Select Your Role</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Each role has a dedicated experience. Choose the portal that matches your access level.
          </p>
          {!isConnected && (
            <div className="mt-4 inline-flex items-center gap-2 text-sm text-amber-500 border border-amber-500/30 bg-amber-500/5 px-4 py-2 rounded-full">
              <Wallet className="w-4 h-4" />
              Connect your wallet above to interact with the application
            </div>
          )}
          {isConnected && address && (
            <div className="mt-4 inline-flex items-center gap-2 text-sm text-emerald-500 border border-emerald-500/30 bg-emerald-500/5 px-4 py-2 rounded-full">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Connected: {address.slice(0, 6)}…{address.slice(-4)}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.map((role, i) => (
            <Card
              key={i}
              className={`flex flex-col border transition-all ${role.border} hover:shadow-xl group`}
            >
              <CardHeader>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 ${role.bg} group-hover:scale-110 transition-transform`}>
                  <role.icon className={`w-6 h-6 ${role.color}`} />
                </div>
                <div>
                  <Badge variant="outline" className="text-xs mb-2">{role.badge}</Badge>
                  <CardTitle className="text-xl">{role.title}</CardTitle>
                  <p className={`text-xs font-medium mt-0.5 ${role.color}`}>{role.subtitle}</p>
                </div>
                <CardDescription className="text-sm leading-relaxed mt-2">
                  {role.desc}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-grow">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-3">Your Flow</p>
                <ol className="space-y-2">
                  {role.steps.map((step, si) => (
                    <li key={si} className="flex items-center gap-2 text-sm">
                      <span className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-bold border ${role.color} ${role.bg}`}>
                        {si + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </CardContent>

              <CardFooter className="pt-4">
                <Link href={role.href} className="w-full">
                  <Button className="w-full group/btn" variant={i === 0 ? "default" : "secondary"}>
                    Enter {role.title} Portal
                    <ChevronRight className="ml-2 w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </main>

      <footer className="border-t py-6 px-8 text-center text-xs text-muted-foreground">
        <div className="flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          FundChain © 2026 — Programmable welfare, powered by blockchain
        </div>
      </footer>
    </div>
  );
}
