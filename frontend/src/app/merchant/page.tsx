"use client";

import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import {
  Store,
  TrendingUp,
  CreditCard,
  History,
  Loader2,
  CheckCircle,
  RefreshCw,
  Wallet,
  Star,
  ArrowDownToLine,
  ShieldCheck,
  AlertCircle,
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
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useConfig,
} from "wagmi";
import { formatEther } from "viem";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { readContract } from "@wagmi/core";

const CATEGORY_MAP = ["Food", "Healthcare", "Education", "Housing", "Agriculture", "Energy", "General"];

function shortenAddress(addr: string) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

function formatDate(ts: number) {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MerchantPage() {
  const { address, isConnected } = useAccount();
  const config = useConfig();

  /* on-chain reads */
  const { data: merchantInfo, refetch: refetchMerchant } = useReadContract({
    address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
    abi: ABIS.MerchantRegistry,
    functionName: "getMerchant",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 2000 },
  }) as { data: any | undefined; refetch: () => void };

  const { data: txCount } = useReadContract({
    address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
    abi: ABIS.Treasury,
    functionName: "transactionCount",
    query: { refetchInterval: 2000 },
  });

  /* local state */
  const [txHistory, setTxHistory] = useState<any[]>([]);
  const [claimConfirmOpen, setClaimConfirmOpen] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);

  const { writeContract, data: hash, isPending, reset: resetWrite } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  /* fetch transaction history for this merchant */
  const fetchTxHistory = useCallback(async () => {
    if (!txCount || !address) return;
    const count = Number(txCount);
    const myTxs: any[] = [];
    const start = Math.max(1, count - 49);
    for (let i = start; i <= count; i++) {
      try {
        const tx = await readContract(config, {
          address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
          abi: ABIS.Treasury,
          functionName: "getTransaction",
          args: [BigInt(i)],
        }) as any;
        if (
          tx.to?.toLowerCase() === address.toLowerCase() ||
          tx.from?.toLowerCase() === address.toLowerCase()
        ) {
          myTxs.push(tx);
        }
      } catch { }
    }
    setTxHistory(myTxs.reverse());
  }, [txCount, address, config]);

  useEffect(() => { fetchTxHistory(); }, [fetchTxHistory]);

  /* tx success */
  useEffect(() => {
    if (isConfirming) toast.loading("Processing claim…", { id: "claim" });
    if (isConfirmed) {
      toast.dismiss("claim");
      toast.success("Funds claimed successfully!");
      setClaimSuccess(true);
      refetchMerchant();
      fetchTxHistory();
      resetWrite();
    }
  }, [isConfirming, isConfirmed]);

  const handleClaimFunds = () => {
    try {
      writeContract({
        address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
        abi: ABIS.Treasury,
        functionName: "claimMerchantFunds",
        args: [],
      });
    } catch (e) {
      toast.error("Failed to claim funds");
      console.error(e);
    }
  };

  /* derived */
  const pendingBalance = merchantInfo ? formatEther(merchantInfo.pendingBalance) : "0";
  const totalEarned = merchantInfo ? formatEther(merchantInfo.totalEarned) : "0";
  const totalClaimed = merchantInfo ? formatEther(merchantInfo.totalClaimed) : "0";
  const reputation = merchantInfo ? Number(merchantInfo.reputationScore) : 0;
  const isWhitelisted = merchantInfo ? merchantInfo.whitelisted : false;
  const isActive = merchantInfo ? merchantInfo.active : false;
  const txCount_ = merchantInfo ? Number(merchantInfo.transactionCount) : 0;
  const isRegistered = merchantInfo?.wallet && merchantInfo.wallet !== "0x0000000000000000000000000000000000000000";

  // Separate tx history by type
  const payments = txHistory.filter((t) => t.txType === "payment");
  const claims = txHistory.filter((t) => t.txType === "claim");

  /* ─────────────── RENDER ─────────────── */
  return (
    <DashboardLayout role="merchant">
      {!isConnected ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <Store className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Connect Your Merchant Wallet</h2>
          <p className="text-muted-foreground">Connect your registered merchant wallet to view earnings and claim funds.</p>
        </div>
      ) : !isRegistered ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <ShieldCheck className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Not Registered</h2>
          <p className="text-muted-foreground max-w-sm">
            This wallet is not registered as a merchant. Contact your welfare administrator to get registered and whitelisted.
          </p>
        </div>
      ) : (
        <div className="space-y-8">

          {/* ── status banner ── */}
          <div className={`flex items-center gap-3 p-3 rounded-xl border text-sm ${isWhitelisted ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"}`}>
            <ShieldCheck className={`w-5 h-5 ${isWhitelisted ? "text-emerald-500" : "text-amber-500"}`} />
            <span className={isWhitelisted ? "text-emerald-500 font-medium" : "text-amber-500 font-medium"}>
              {isWhitelisted
                ? `${merchantInfo.name} — Verified & Whitelisted to accept welfare payments`
                : `${merchantInfo.name || "Your merchant"} — Pending whitelist approval from administrator`}
            </span>
          </div>

          {/* ═══ EARNINGS OVERVIEW ═══ */}
          <section>
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-primary" /> Earnings Overview
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-1">Ready to Claim</p>
                  <p className="text-3xl font-black text-primary">{Number(pendingBalance).toFixed(4)} ETH</p>
                  <p className="text-xs text-muted-foreground mt-2">Available from processed payments</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-1">Total Earned</p>
                  <p className="text-3xl font-bold">{Number(totalEarned).toFixed(4)} ETH</p>
                  <p className="text-xs text-muted-foreground mt-2">From {txCount_} welfare transactions</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-1">Total Claimed</p>
                  <p className="text-3xl font-bold">{Number(totalClaimed).toFixed(4)} ETH</p>
                  <p className="text-xs text-muted-foreground mt-2">Successfully withdrawn</p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* ═══ CLAIM FUNDS ═══ */}
          <section id="claim">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary" /> Claim Funds
                </h2>
                <p className="text-sm text-muted-foreground">Withdraw your pending balance to your wallet.</p>
              </div>
            </div>

            <Card className={`border-2 ${Number(pendingBalance) > 0 ? "border-primary/20" : "border-muted"}`}>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Claimable Balance</p>
                    <p className="text-4xl font-black mt-1">{Number(pendingBalance).toFixed(4)} ETH</p>
                    {Number(pendingBalance) === 0 && (
                      <p className="text-xs text-muted-foreground mt-2">No pending funds yet. Funds appear here after beneficiaries spend at your store.</p>
                    )}
                  </div>
                  <Button
                    size="lg"
                    className="rounded-full px-8 shrink-0"
                    onClick={() => { setClaimSuccess(false); setClaimConfirmOpen(true); }}
                    disabled={Number(pendingBalance) === 0 || !isWhitelisted}
                  >
                    <ArrowDownToLine className="w-4 h-4 mr-2" />
                    Claim Funds
                  </Button>
                </div>

                {/* Reputation */}
                <Separator className="my-5" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium mb-1">Merchant Reputation</p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={`w-4 h-4 ${reputation >= s * 20 ? "text-amber-500 fill-current" : "text-muted"}`} />
                      ))}
                      <span className="text-sm ml-2 font-semibold">{reputation}/100</span>
                    </div>
                  </div>
                  <Badge variant={isWhitelisted ? "default" : "secondary"}>
                    {isWhitelisted ? "Whitelisted" : "Not Whitelisted"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* ═══ PAYMENT HISTORY ═══ */}
          <section id="history">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <History className="w-5 h-5 text-primary" /> Payment History
              </h2>
              <Button variant="ghost" size="sm" onClick={fetchTxHistory}>
                <RefreshCw className="w-3 h-3 mr-1" /> Refresh
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Received Payments */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Received Payments</CardTitle>
                  <CardDescription>Payments from beneficiaries at your store</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {payments.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground text-sm">
                      No payments received yet.
                    </div>
                  ) : (
                    <div className="divide-y">
                      {payments.map((tx: any, i) => (
                        <div key={i} className="flex items-center justify-between p-4">
                          <div>
                            <p className="text-sm font-medium">From {shortenAddress(tx.from)}</p>
                            <p className="text-xs text-muted-foreground">{formatDate(Number(tx.timestamp))}</p>
                            <Badge variant="outline" className="text-xs mt-1">{CATEGORY_MAP[tx.category] || "General"}</Badge>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-emerald-500">+{Number(formatEther(tx.amount)).toFixed(4)} ETH</p>
                            <Badge variant="outline" className="text-[10px] mt-1">Pending Claim</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Claim History */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Claim History</CardTitle>
                  <CardDescription>Funds you've withdrawn to your wallet</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {claims.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground text-sm">
                      No claims made yet.
                    </div>
                  ) : (
                    <div className="divide-y">
                      {claims.map((tx: any, i) => (
                        <div key={i} className="flex items-center justify-between p-4">
                          <div>
                            <p className="text-sm font-medium">Funds Claimed</p>
                            <p className="text-xs text-muted-foreground">{formatDate(Number(tx.timestamp))}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{Number(formatEther(tx.amount)).toFixed(4)} ETH</p>
                            <Badge className="text-[10px] mt-1 bg-emerald-500/10 text-emerald-500 border-none">Claimed</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </section>

        </div>
      )}

      {/* ═══ CLAIM CONFIRMATION DIALOG ═══ */}
      <Dialog open={claimConfirmOpen} onOpenChange={(o) => { if (!isPending && !isConfirming) setClaimConfirmOpen(o); }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirm Fund Claim</DialogTitle>
            <DialogDescription>Review your claim before proceeding.</DialogDescription>
          </DialogHeader>

          {!claimSuccess ? (
            <>
              <div className="bg-muted/30 rounded-xl p-4 space-y-3 text-sm">
                <p className="font-semibold">Claim Summary</p>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Merchant</span>
                  <span className="font-medium">{merchantInfo?.name || shortenAddress(address || "")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Destination</span>
                  <span className="font-mono text-xs">{shortenAddress(address || "")}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-bold">
                  <span>Amount to Claim</span>
                  <span className="text-primary">{Number(pendingBalance).toFixed(4)} ETH</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Funds will be transferred directly to your connected wallet. This action will clear your pending balance.
              </p>
              <DialogFooter className="gap-2 mt-2">
                <Button variant="ghost" onClick={() => setClaimConfirmOpen(false)} disabled={isPending || isConfirming}>
                  Cancel
                </Button>
                <Button onClick={handleClaimFunds} disabled={isPending || isConfirming}>
                  {isPending ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirm in Wallet…</>
                  ) : isConfirming ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing…</>
                  ) : (
                    <><ArrowDownToLine className="w-4 h-4 mr-2" /> Claim Now</>
                  )}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <div className="flex flex-col items-center py-6 gap-4 text-center">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-emerald-500" />
                </div>
                <p className="font-bold text-xl">Funds Claimed!</p>
                <p className="text-sm text-muted-foreground">Your funds have been transferred to your wallet successfully.</p>
                <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">Confirmed</Badge>
              </div>
              <DialogFooter>
                <Button className="w-full" onClick={() => setClaimConfirmOpen(false)}>Done</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

    </DashboardLayout>
  );
}
