"use client";

import React from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { 
  Wallet, 
  ShoppingBag, 
  History, 
  AlertCircle,
  QrCode,
  ArrowUpRight,
  Users as UsersIcon
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAccount, useReadContract } from "wagmi";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { formatEther } from "viem";

const CATEGORY_MAP = [
  "Food",
  "Healthcare",
  "Education",
  "Housing",
  "Agriculture",
  "Energy",
  "General"
];

export default function BeneficiaryPage() {
  const { address, isConnected } = useAccount();

  const { data: activeAllocations } = useReadContract({
    address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
    abi: ABIS.BeneficiaryRegistry,
    functionName: 'getActiveAllocations',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
    }
  }) as { data: any[] | undefined };

  const { data: beneficiaryInfo } = useReadContract({
    address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
    abi: ABIS.BeneficiaryRegistry,
    functionName: 'getBeneficiary',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
    }
  }) as { data: any | undefined };

  const allocations = activeAllocations || [];

  return (
    <DashboardLayout>
      {!isConnected ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <Wallet className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
          <p className="text-muted-foreground">Please connect your wallet to view your active welfare allocations.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Section */}
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <Wallet className="mr-2 h-6 w-6 text-primary" />
                Your Active Allocations
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {allocations.length === 0 ? (
                  <Card className="col-span-1 md:col-span-2 border-dashed">
                    <CardContent className="p-12 text-center text-muted-foreground flex justify-center items-center flex-col">
                      <ShoppingBag className="w-12 h-12 mb-4 opacity-20" />
                      <p>You have no active allocations at the moment.</p>
                    </CardContent>
                  </Card>
                ) : allocations.map((alloc, i) => {
                  const total = Number(formatEther(alloc.amount));
                  const remaining = Number(formatEther(alloc.remaining));
                  const used = total > 0 ? ((total - remaining) / total) * 100 : 0;
                  
                  // Calculate days left
                  const expiryMs = Number(alloc.expiryTimestamp) * 1000;
                  const daysLeft = Math.max(0, Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24)));
                  
                  return (
                    <Card key={i} className="overflow-hidden border-primary/5 hover:border-primary/20 transition-all">
                      <CardHeader className="bg-muted/30 pb-4">
                        <div className="flex justify-between items-start">
                          <Badge variant="outline" className="bg-background">{CATEGORY_MAP[alloc.category]}</Badge>
                          <span className="text-xs text-muted-foreground flex items-center">
                            <AlertCircle className="w-3 h-3 mr-1" /> Exp: {daysLeft} days
                          </span>
                        </div>
                        <CardTitle className="mt-2 text-xl">{remaining.toFixed(4)} ETH</CardTitle>
                        <CardDescription>Scheme ID: {Number(alloc.schemeId)}</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <div className="flex justify-between text-xs mb-2">
                          <span className="text-muted-foreground">Budget Utilization</span>
                          <span className="font-medium">{used.toFixed(0)}%</span>
                        </div>
                        <Progress value={used} className="h-2" />
                      </CardContent>
                      <CardFooter className="bg-muted/5 flex justify-between">
                        <Button variant="outline" size="sm" className="w-full mr-2">
                          <History className="w-4 h-4 mr-2" /> History
                        </Button>
                        <Button size="sm" className="w-full">
                          <ShoppingBag className="w-4 h-4 mr-2" /> Spend
                        </Button>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            </section>

            {/* Simulated Spending History */}
            <section>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <ArrowUpRight className="mr-2 h-6 w-6 text-primary" />
                Recent Spending
              </h2>
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {/* Placeholder content until indexing is used */}
                    <div className="p-8 text-center text-muted-foreground">
                      No recent transactions found on this network.
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="justify-center border-t py-4">
                  <Button variant="ghost" size="sm" className="text-primary font-medium">View All History</Button>
                </CardFooter>
              </Card>
            </section>
          </div>

          {/* Sidebar Section */}
          <div className="space-y-8">
            <Card className="bg-primary text-primary-foreground border-none shadow-xl shadow-primary/20">
              <CardHeader>
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-2">
                  <QrCode className="w-6 h-6 text-white" />
                </div>
                <CardTitle>In-Store Payment</CardTitle>
                <CardDescription className="text-primary-foreground/80">
                  Show this QR to a verified merchant to authorize your payment.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center pb-8 p-6">
                <div className="w-48 h-48 bg-white rounded-2xl p-4 shadow-inner">
                  {/* QR Simulation */}
                  <div className="w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-100 to-slate-200 rounded-lg flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(black 1px, transparent 0)', backgroundSize: '10px 10px'}}></div>
                    <UsersIcon className="w-16 h-16 text-primary/20" />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="secondary" className="w-full font-bold">Refresh Code</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Identity Verification</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-3 text-sm">
                  <div className={`w-2 h-2 rounded-full ${beneficiaryInfo?.verified ? 'bg-emerald-500' : 'bg-muted'}`}></div>
                  <span className="text-muted-foreground">
                    {beneficiaryInfo?.verified ? 'ID Verified (Aadhaar/PAN)' : 'ID Unverified'}
                  </span>
                </div>
                <div className="flex items-center space-x-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                  <span className="text-muted-foreground">Wallet Linked</span>
                </div>
                {beneficiaryInfo?.verified && (
                  <div className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                    <span className="text-muted-foreground">Liveness Check Required to Spend</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
