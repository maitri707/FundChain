"use client";

import React from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { 
  ShieldCheck, 
  Users, 
  Store, 
  ChevronRight, 
  ArrowUpRight,
  Wallet,
  Activity
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAccount } from "wagmi";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { isConnected, address } = useAccount();

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">System Overview</h1>
            <p className="text-muted-foreground">Welcome back to the FundChain portal.</p>
          </div>
          {isConnected && (
            <div className="flex items-center space-x-2 bg-muted/50 px-4 py-2 rounded-full border border-primary/20">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-sm font-mono">{address?.slice(0, 6)}...{address?.slice(-4)}</span>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { 
              title: "Administrative Governance", 
              desc: "Manage schemes and approve allocations.", 
              icon: ShieldCheck, 
              href: "/admin", 
              color: "text-primary", 
              bg: "bg-primary/10" 
            },
            { 
              title: "Beneficiary Access", 
              desc: "View allocations and spend welfare funds.", 
              icon: Users, 
              href: "/beneficiary", 
              color: "text-blue-500", 
              bg: "bg-blue-500/10" 
            },
            { 
              title: "Merchant Services", 
              desc: "Claim payments and verify transactions.", 
              icon: Store, 
              href: "/merchant", 
              color: "text-emerald-500", 
              bg: "bg-emerald-500/10" 
            },
          ].map((action, i) => (
            <Link key={i} href={action.href} className="flex h-full">
              <Card className="flex flex-col w-full h-full hover:border-primary/30 transition-all hover:shadow-lg group cursor-pointer border-muted-foreground/10">
                <CardHeader>
                  <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-2 group-hover:scale-110 transition-transform", action.bg)}>
                    <action.icon className={cn("w-6 h-6", action.color)} />
                  </div>
                  <CardTitle className="text-xl">{action.title}</CardTitle>
                  <CardDescription>{action.desc}</CardDescription>
                </CardHeader>
                <div className="mt-auto" />
                <CardFooter className="pt-4">
                  <span className="text-sm font-medium flex items-center text-primary">
                    Open Dashboard <ChevronRight className="ml-1 w-4 h-4" />
                  </span>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>

        {/* Global Stats or Info */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10">
          <Card className="border-muted-foreground/10">
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <Activity className="mr-2 h-5 w-5 text-primary" />
                Network Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex justify-between items-center border-b border-muted/50 pb-2">
                <span className="text-muted-foreground">Current Network</span>
                <span className="font-medium">Ethereum Sepolia</span>
              </div>
              <div className="flex justify-between items-center border-b border-muted/50 pb-2">
                <span className="text-muted-foreground">Contract Version</span>
                <span className="font-medium">v1.2.0-Alpha</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Global Payouts</span>
                <span className="font-semibold text-primary">1,402.50 ETH</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary/5 to-transparent border-muted-foreground/10">
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <Wallet className="mr-2 h-5 w-5 text-primary" />
                Treasury Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-end mb-1 text-sm">
                  <span>Current Liquidity</span>
                  <span className="font-bold text-lg text-primary">850.00 ETH</span>
                </div>
                <div className="w-full bg-muted rounded-full h-3">
                  <div className="bg-primary h-3 rounded-full" style={{ width: '85%' }}></div>
                </div>
                <p className="text-xs text-muted-foreground">
                  The treasury is currently 85% liquid. Sufficient for all pending allocations.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

