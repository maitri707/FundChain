"use client";

import React, { useEffect } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { 
  BarChart3, 
  ChevronRight, 
  CreditCard, 
  Download, 
  Star,
  Zap,
  Store
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { formatEther } from "viem";
import { toast } from "sonner";

// Simulated chart data for visual aesthetics
const data = [
  { name: "Mon", sales: 1.2 },
  { name: "Tue", sales: 2.1 },
  { name: "Wed", sales: 1.8 },
  { name: "Thu", sales: 3.5 },
  { name: "Fri", sales: 2.8 },
  { name: "Sat", sales: 4.2 },
  { name: "Sun", sales: 3.9 },
];

export default function MerchantPage() {
  const { address, isConnected } = useAccount();

  const { data: merchantInfo } = useReadContract({
    address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
    abi: ABIS.MerchantRegistry,
    functionName: 'getMerchant',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
    }
  }) as { data: any | undefined };

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    if (isConfirming) {
      toast.loading("Claim transaction is processing...", { id: "tx-claim" });
    }
    if (isConfirmed) {
      toast.dismiss("tx-claim");
      toast.success("Funds claimed successfully!");
    }
  }, [isConfirming, isConfirmed]);

  const handleClaimFunds = () => {
    if (!merchantInfo || Number(merchantInfo.pendingBalance) === 0) {
      return toast.error("No funds available to claim");
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
        abi: ABIS.Treasury,
        functionName: 'claimMerchantFunds',
        args: []
      });
    } catch (e) {
      toast.error("Failed to claim funds");
      console.error(e);
    }
  };

  const pendingBalance = merchantInfo ? formatEther(merchantInfo.pendingBalance) : "0";
  const reputation = merchantInfo ? Number(merchantInfo.reputationScore) : 0;
  const isWhitelisted = merchantInfo ? merchantInfo.whitelisted : false;
  const txCount = merchantInfo ? Number(merchantInfo.transactionCount) : 0;

  return (
    <DashboardLayout>
      {!isConnected ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <Store className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Connect Your Store Wallet</h2>
          <p className="text-muted-foreground">Please connect your registered merchant wallet to view analytics and claim funds.</p>
        </div>
      ) : (
        <div className="flex flex-col space-y-8">
          {/* Top Section: Balances & Reputation */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="md:col-span-2 relative overflow-hidden bg-gradient-to-br from-background to-muted/50 border-primary/10">
              <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                <Zap className="w-32 h-32" />
              </div>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardDescription>Claimable Balance</CardDescription>
                  <Badge variant={isWhitelisted ? "default" : "secondary"}>
                    {isWhitelisted ? 'Whitelisted & Verified' : 'Unregistered / Unverified'}
                  </Badge>
                </div>
                <CardTitle className="text-4xl font-black">{Number(pendingBalance).toFixed(4)} ETH</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2 text-sm text-emerald-500 font-medium">
                  <BarChart3 className="w-4 h-4" />
                  <span>Based on {txCount} successful transactions</span>
                </div>
              </CardContent>
              <CardFooter className="flex space-x-4">
                <Button 
                  size="lg" 
                  className="rounded-full px-8 shadow-lg shadow-primary/20"
                  onClick={handleClaimFunds}
                  disabled={isPending || isConfirming || Number(pendingBalance) === 0}
                >
                  {isPending ? "Confirming..." : isConfirming ? "Processing..." : "Claim Funds Now"}
                </Button>
                <Button variant="outline" size="lg" className="rounded-full">
                  View Reports
                </Button>
              </CardFooter>
            </Card>

            <Card className="border-amber-500/20 bg-amber-500/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  Merchant Reputation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-1 text-amber-500 mb-4">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className={`w-5 h-5 ${reputation >= s * 20 ? 'fill-current' : ''}`} />
                  ))}
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Trust Score</span>
                    <span className="font-bold">{reputation}/100</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Total Services</span>
                    <span className="font-bold">{txCount}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <span className={`font-bold ${isWhitelisted ? 'text-emerald-500' : 'text-amber-500'}`}>
                      {isWhitelisted ? 'Active' : 'Pending'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Middle Section: Sales Chart & Verification */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Sales Overview</CardTitle>
                <CardDescription>Weekly sales through welfare schemes.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                      <defs>
                        <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'hsl(var(--background))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                        itemStyle={{ color: 'hsl(var(--primary))' }}
                      />
                      <Area type="monotone" dataKey="sales" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Category Whitelist</CardTitle>
                  <CardDescription>Verified categories for your store.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
                    <span className="text-sm font-medium">Food & Groceries</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-none">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
                    <span className="text-sm font-medium">Farming Supplies</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-none">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl border opacity-50">
                    <span className="text-sm font-medium">Healthcare</span>
                    <Badge variant="outline">Unverified</Badge>
                  </div>
                  <Button variant="ghost" className="w-full text-xs text-primary mt-2">
                    Request New Category <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-muted/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-3 mb-4">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <span className="font-bold">Payout Method</span>
                  </div>
                  <div className="text-sm text-muted-foreground mb-4">
                    Direct transfer to bank via crypto-settlement or stablecoin withdraw.
                  </div>
                  <Button variant="secondary" className="w-full" size="sm">Modify Payouts</Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Bottom Section: Transactions */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Sales</CardTitle>
                <CardDescription>Latest transactions from beneficiaries.</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Simulated recent logs until The Graph indexing is implemented */}
                {[
                  { user: "0x82...b912", amount: "0.05 ETH", scheme: "Food Subsidy", time: "12 mins ago" },
                  { user: "0x12...f9A4", amount: "0.12 ETH", scheme: "Agri-Grant", time: "45 mins ago" },
                  { user: "0x34...dE21", amount: "0.05 ETH", scheme: "Food Subsidy", time: "2 hours ago" },
                ].map((tx, i) => (
                  <div key={i} className="flex items-center justify-between p-4 border rounded-2xl hover:bg-muted/30 transition-all cursor-pointer">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold text-xs">
                        {tx.user.slice(0, 4)}
                      </div>
                      <div>
                        <p className="font-medium">{tx.user}</p>
                        <p className="text-xs text-muted-foreground">{tx.scheme}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-500">+{tx.amount}</p>
                      <p className="text-[10px] text-muted-foreground uppercase">{tx.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
