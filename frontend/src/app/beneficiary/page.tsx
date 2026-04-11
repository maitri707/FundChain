"use client";

import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import {
  Wallet,
  ShoppingBag,
  History,
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Loader2,
  Clock,
  Store,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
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
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useConfig,
} from "wagmi";
import { parseEther, formatEther } from "viem";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { readContract } from "@wagmi/core";

const CATEGORY_MAP = ["Food", "Healthcare", "Education", "Housing", "Agriculture", "Energy", "General"];

function formatExpiry(ts: number) {
  if (!ts) return "N/A";
  const diff = ts * 1000 - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  const date = new Date(ts * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return `${date} (${days}d left)`;
}

function shortenAddress(addr: string) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

function formatDate(ts: number) {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/* ─── Step Indicator ─── */
function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      {steps.map((s, i) => (
        <React.Fragment key={i}>
          <div className={`flex items-center gap-1.5 text-xs font-medium ${i < current ? "text-primary" : i === current ? "text-foreground" : "text-muted-foreground"}`}>
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${i < current ? "bg-primary border-primary text-primary-foreground" : i === current ? "border-foreground" : "border-muted-foreground"}`}>
              {i < current ? <CheckCircle className="w-3 h-3" /> : i + 1}
            </div>
            <span className="hidden sm:block">{s}</span>
          </div>
          {i < steps.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />}
        </React.Fragment>
      ))}
    </div>
  );
}

export default function BeneficiaryPage() {
  const { address, isConnected } = useAccount();
  const config = useConfig();

  /* on-chain reads */
  const { data: activeAllocations, refetch: refetchAllocations } = useReadContract({
    address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
    abi: ABIS.BeneficiaryRegistry,
    functionName: "getActiveAllocations",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 2000 },
  }) as { data: any[] | undefined; refetch: () => void };

  const { data: allAllocations, refetch: refetchAllAllocations } = useReadContract({
    address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
    abi: ABIS.BeneficiaryRegistry,
    functionName: "getAllocations",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 2000 },
  }) as { data: any[] | undefined; refetch: () => void };

  const { data: beneficiaryInfo } = useReadContract({
    address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
    abi: ABIS.BeneficiaryRegistry,
    functionName: "getBeneficiary",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 2000 },
  }) as { data: any | undefined };

  const { data: txCount } = useReadContract({
    address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
    abi: ABIS.Treasury,
    functionName: "transactionCount",
    query: { refetchInterval: 2000 },
  });

  /* local state */
  const [merchants, setMerchants] = useState<any[]>([]);
  const [eligibleMerchants, setEligibleMerchants] = useState<any[]>([]);
  const [schemeNames, setSchemeNames] = useState<Record<number, string>>({});
  const [txHistory, setTxHistory] = useState<any[]>([]);

  /* spend dialog state */
  const [spendOpen, setSpendOpen] = useState(false);
  const [spendStep, setSpendStep] = useState(0); // 0=allocation 1=merchant 2=amount 3=confirm 4=result
  const [selectedAllocIdx, setSelectedAllocIdx] = useState<number | null>(null);
  const [selectedMerchant, setSelectedMerchant] = useState<any | null>(null);
  const [spendAmount, setSpendAmount] = useState("");
  const [spendSuccess, setSpendSuccess] = useState(false);

  const { writeContract, data: hash, isPending, reset: resetWrite, error: txError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    if (txError) {
      console.error("WAGMI FULL ERROR:", txError);
      const walkError = (err: any): any => err?.walk ? err.walk() : err;
      const rootError = walkError(txError);
      const reason = rootError?.cause?.reason || rootError?.details || txError.message || "Execution Reverted";
      toast.error(`Smart Contract Error: ${reason}`, { duration: 8000 });
    }
  }, [txError]);

  const allocations = activeAllocations || [];

  /* fetch scheme names */
  const fetchSchemeNames = useCallback(async () => {
    const uniqueIds = Array.from(new Set((allAllocations || []).map((a: any) => Number(a.schemeId))));
    const names: Record<number, string> = {};
    for (const id of uniqueIds) {
      if (!id) continue;
      try {
        const s = await readContract(config, {
          address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
          abi: ABIS.SchemeManager,
          functionName: "getScheme",
          args: [BigInt(id)],
        }) as any;
        names[id] = s.name;
      } catch { }
    }
    setSchemeNames(names);
  }, [allAllocations, config]);

  /* fetch merchants */
  const fetchMerchants = useCallback(async () => {
    try {
      const addrs = await readContract(config, {
        address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
        abi: ABIS.MerchantRegistry,
        functionName: "getAllMerchants",
        args: [],
      }) as string[];
      const details = await Promise.all(
        addrs.map((a) =>
          readContract(config, {
            address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
            abi: ABIS.MerchantRegistry,
            functionName: "getMerchant",
            args: [a],
          })
        )
      );
      setMerchants(details);
    } catch { }
  }, [config]);

  /* fetch tx history for this beneficiary */
  const fetchTxHistory = useCallback(async () => {
    if (!txCount || !address) return;
    const count = Number(txCount);
    const myTxs: any[] = [];
    // fetch last 50 transactions max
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
          tx.from?.toLowerCase() === address.toLowerCase() ||
          tx.to?.toLowerCase() === address.toLowerCase()
        ) {
          myTxs.push(tx);
        }
      } catch { }
    }
    setTxHistory(myTxs.reverse());
  }, [txCount, address, config]);

  useEffect(() => { fetchMerchants(); }, [fetchMerchants]);
  useEffect(() => { fetchSchemeNames(); }, [fetchSchemeNames]);
  useEffect(() => { fetchTxHistory(); }, [fetchTxHistory]);

  /* filter eligible merchants by allocation category */
  useEffect(() => {
    if (selectedAllocIdx === null || allocations.length === 0) return;
    const alloc = allocations[selectedAllocIdx];
    if (!alloc) return;
    const eligible = merchants.filter(
      (m: any) =>
        m.whitelisted &&
        m.active
    );
    setEligibleMerchants(eligible);
  }, [selectedAllocIdx, merchants, allocations]);

  /* tx success */
  useEffect(() => {
    if (isConfirmed) {
      toast.success("Payment confirmed!");
      setSpendSuccess(true);
      setSpendStep(4);
      refetchAllocations();
      refetchAllAllocations();
      fetchTxHistory();
      resetWrite();
    }
  }, [isConfirmed]);

  const openSpendForAlloc = (globalIdx: number) => {
    // globalIdx is the index in ALL allocations, not just active
    // Find the actual allocation index in allAllocations that matches the active one
    const activeAlloc = allocations[globalIdx];
    if (!activeAlloc) return;

    // Find the real index in the full allocations array
    const allAllocs = allAllocations || [];
    const realIdx = allAllocs.findIndex(
      (a: any) =>
        Number(a.schemeId) === Number(activeAlloc.schemeId) &&
        Number(a.amount) === Number(activeAlloc.amount) &&
        Number(a.expiryTimestamp) === Number(activeAlloc.expiryTimestamp)
    );

    setSelectedAllocIdx(globalIdx);
    setSpendStep(0);
    setSelectedMerchant(null);
    setSpendAmount("");
    setSpendSuccess(false);
    setSpendOpen(true);
  };

  const handleSpend = () => {
    if (!address || selectedAllocIdx === null || !selectedMerchant) return;
    if (!spendAmount || Number(spendAmount) <= 0) return toast.error("Enter a valid amount");

    // Find real index
    const activeAlloc = allocations[selectedAllocIdx];
    const allAllocs = allAllocations || [];
    const realIdx = allAllocs.findIndex(
      (a: any) =>
        Number(a.schemeId) === Number(activeAlloc.schemeId) &&
        Number(a.amount) === Number(activeAlloc.amount) &&
        Number(a.expiryTimestamp) === Number(activeAlloc.expiryTimestamp)
    );

    if (realIdx < 0) return toast.error("Could not find allocation index");

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
        abi: ABIS.Treasury,
        functionName: "processPayment",
        args: [
          address,
          selectedMerchant.wallet as `0x${string}`,
          parseEther(spendAmount),
          BigInt(realIdx),
          "",
        ],
      });
    } catch (e) {
      toast.error("Payment failed. Check details and try again.");
      console.error(e);
    }
  };

  const selectedAlloc = selectedAllocIdx !== null ? allocations[selectedAllocIdx] : null;
  const maxSpend = selectedAlloc ? Number(formatEther(selectedAlloc.remaining)) : 0;

  /* ─────────────── RENDER ─────────────── */
  return (
    <DashboardLayout role="beneficiary">
      {!isConnected ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <Wallet className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
          <p className="text-muted-foreground">Connect your wallet to view your welfare allocations.</p>
        </div>
      ) : (
        <div className="space-y-10">

          {/* ── identity banner ── */}
          {beneficiaryInfo?.wallet && (
            <div className={`flex items-center gap-3 p-3 rounded-xl border text-sm ${beneficiaryInfo.verified ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"}`}>
              <ShieldCheck className={`w-5 h-5 ${beneficiaryInfo.verified ? "text-emerald-500" : "text-amber-500"}`} />
              <span className={beneficiaryInfo.verified ? "text-emerald-500 font-medium" : "text-amber-500 font-medium"}>
                {beneficiaryInfo.verified ? `Verified beneficiary — ${beneficiaryInfo.name}` : "Your identity is not yet verified. Contact your welfare administrator."}
              </span>
            </div>
          )}

          {/* ═══ MY FUNDS ═══ */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Wallet className="w-5 h-5 text-primary" /> My Active Funds
              </h2>
              <Button variant="ghost" size="sm" onClick={() => { refetchAllocations(); fetchSchemeNames(); }}>
                <RefreshCw className="w-3 h-3 mr-1" /> Refresh
              </Button>
            </div>

            {allocations.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="p-12 text-center text-muted-foreground flex justify-center items-center flex-col">
                  <ShoppingBag className="w-12 h-12 mb-4 opacity-20" />
                  <p className="font-medium">No active fund allocations</p>
                  <p className="text-sm mt-1">Your administrator has not allocated any funds yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {allocations.map((alloc: any, i: number) => {
                  const total = Number(formatEther(alloc.amount));
                  const remaining = Number(formatEther(alloc.remaining));
                  const used = total > 0 ? ((total - remaining) / total) * 100 : 0;
                  const daysLeft = Math.max(0, Math.ceil((Number(alloc.expiryTimestamp) * 1000 - Date.now()) / (1000 * 60 * 60 * 24)));
                  const isNearExpiry = daysLeft <= 7 && daysLeft > 0;
                  const isExpired = daysLeft === 0;
                  const schemeName = schemeNames[Number(alloc.schemeId)] || `Scheme #${Number(alloc.schemeId)}`;

                  return (
                    <Card key={i} className="overflow-hidden border-primary/5 hover:border-primary/20 transition-all">
                      <CardHeader className="bg-muted/30 pb-4">
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <p className="text-xs text-muted-foreground font-medium mb-1">{schemeName}</p>
                            <Badge variant="outline" className="text-xs">{CATEGORY_MAP[alloc.category]}</Badge>
                          </div>
                          <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full border ${isExpired ? "border-destructive/30 text-destructive" : isNearExpiry ? "border-amber-500/30 text-amber-500" : "border-muted text-muted-foreground"}`}>
                            <Clock className="w-3 h-3" />
                            <span>{isExpired ? "Expired" : `${daysLeft}d left`}</span>
                          </div>
                        </div>
                        <CardTitle className="mt-3 text-2xl">{remaining.toFixed(4)} ETH</CardTitle>
                        <CardDescription className="text-xs">of {total.toFixed(4)} ETH total · Expires {formatExpiry(Number(alloc.expiryTimestamp))}</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <div className="flex justify-between text-xs mb-2">
                          <span className="text-muted-foreground">Used</span>
                          <span className="font-medium">{used.toFixed(0)}%</span>
                        </div>
                        <Progress value={used} className="h-1.5" />
                        <p className="text-xs text-muted-foreground mt-2">
                          Restricted to: <span className="font-medium text-foreground">{CATEGORY_MAP[alloc.category]}</span> merchants only
                        </p>
                      </CardContent>
                      <CardFooter className="bg-muted/5 pt-3 pb-4">
                        <Button
                          className="w-full"
                          disabled={isExpired || remaining <= 0}
                          onClick={() => openSpendForAlloc(i)}
                        >
                          <ShoppingBag className="w-4 h-4 mr-2" />
                          {isExpired ? "Expired" : remaining <= 0 ? "Fully Spent" : "Spend Funds"}
                        </Button>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* ═══ TRANSACTION HISTORY ═══ */}
          <section id="history">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <History className="w-5 h-5 text-primary" /> Transaction History
              </h2>
              <Button variant="ghost" size="sm" onClick={fetchTxHistory}>
                <RefreshCw className="w-3 h-3 mr-1" /> Refresh
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                {txHistory.length === 0 ? (
                  <div className="p-10 text-center text-muted-foreground">
                    <History className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p>No transactions found on this network.</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {txHistory.map((tx: any, i: number) => {
                      const isPayment = tx.txType === "payment";
                      const isAlloc = tx.txType === "allocation";
                      const amount = formatEther(tx.amount);
                      const isIncoming = tx.to?.toLowerCase() === address?.toLowerCase();
                      return (
                        <div key={i} className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center ${isAlloc ? "bg-primary/10" : "bg-muted"}`}>
                              {isAlloc ? <Wallet className="w-4 h-4 text-primary" /> : <ShoppingBag className="w-4 h-4 text-muted-foreground" />}
                            </div>
                            <div>
                              <p className="text-sm font-medium capitalize">
                                {isAlloc ? "Funds Allocated" : isPayment ? `Payment to ${shortenAddress(tx.to)}` : tx.txType}
                              </p>
                              <p className="text-xs text-muted-foreground">{formatDate(Number(tx.timestamp))} · {CATEGORY_MAP[tx.category] || "General"}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`text-sm font-bold ${isIncoming ? "text-emerald-500" : "text-foreground"}`}>
                              {isIncoming ? "+" : "-"}{Number(amount).toFixed(4)} ETH
                            </p>
                            <Badge variant="outline" className="text-[10px] mt-0.5">Confirmed</Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

        </div>
      )}

      {/* ═══ SPEND DIALOG ═══ */}
      <Dialog open={spendOpen} onOpenChange={(o) => { if (!isPending && !isConfirming) setSpendOpen(o); }}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Spend Welfare Funds</DialogTitle>
            <DialogDescription>
              {spendStep < 4 ? "Follow the steps to initiate a verified payment." : spendSuccess ? "Your payment has been processed." : ""}
            </DialogDescription>
          </DialogHeader>

          {spendStep < 4 && (
            <StepIndicator steps={["Select Fund", "Choose Merchant", "Enter Amount", "Confirm"]} current={spendStep} />
          )}

          {/* Step 0: Allocation already selected (pre-selected from card) */}
          {spendStep === 0 && selectedAlloc && (
            <div className="space-y-3">
              <div className="bg-muted/30 rounded-xl p-4 space-y-2 text-sm">
                <p className="font-semibold">Selected Fund</p>
                <div className="flex justify-between"><span className="text-muted-foreground">Scheme</span><span>{schemeNames[Number(selectedAlloc.schemeId)] || `Scheme #${Number(selectedAlloc.schemeId)}`}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Category</span><Badge variant="outline">{CATEGORY_MAP[selectedAlloc.category]}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Available</span><span className="font-bold text-primary">{Number(formatEther(selectedAlloc.remaining)).toFixed(4)} ETH</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Expires</span><span>{formatExpiry(Number(selectedAlloc.expiryTimestamp))}</span></div>
              </div>
              <p className="text-xs text-muted-foreground">Funds can only be spent at merchants who accept <strong>{CATEGORY_MAP[selectedAlloc.category]}</strong> payments.</p>
            </div>
          )}

          {/* Step 1: Choose Merchant */}
          {spendStep === 1 && (
            <div className="space-y-3">
              <Label>Eligible Merchants</Label>
              {eligibleMerchants.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground text-sm border rounded-xl">
                  <Store className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  No eligible merchants found for this fund category.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {eligibleMerchants.map((m: any, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedMerchant(m)}
                      className={`w-full text-left p-3 rounded-lg border transition-all ${selectedMerchant?.wallet === m.wallet ? "border-primary bg-primary/5" : "border-muted hover:border-primary/40"}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{m.name || "Unnamed Merchant"}</span>
                        {selectedMerchant?.wallet === m.wallet && <CheckCircle className="w-4 h-4 text-primary" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{m.businessType || "—"} · {m.location || "—"}</p>
                      <p className="text-xs font-mono text-muted-foreground mt-1">{shortenAddress(m.wallet)}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Enter Amount */}
          {spendStep === 2 && selectedAlloc && (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-xl p-3 text-sm">
                <p className="text-muted-foreground text-xs mb-1">Spending at</p>
                <p className="font-semibold">{selectedMerchant?.name || shortenAddress(selectedMerchant?.wallet)}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (ETH)</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="0.0"
                  min="0.0001"
                  max={maxSpend.toString()}
                  step="0.0001"
                  value={spendAmount}
                  onChange={(e) => setSpendAmount(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Available: <span className="font-medium text-foreground">{maxSpend.toFixed(4)} ETH</span>
                </p>
              </div>
              {spendAmount && Number(spendAmount) > maxSpend && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Exceeds available balance
                </p>
              )}
            </div>
          )}

          {/* Step 3: Confirm Summary */}
          {spendStep === 3 && selectedAlloc && (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-xl p-4 space-y-3 text-sm">
                <p className="font-semibold text-base">Payment Summary</p>
                <div className="flex justify-between"><span className="text-muted-foreground">From Fund</span><span>{schemeNames[Number(selectedAlloc.schemeId)] || `Scheme #${Number(selectedAlloc.schemeId)}`}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Category</span><Badge variant="outline">{CATEGORY_MAP[selectedAlloc.category]}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">To Merchant</span><span className="font-medium">{selectedMerchant?.name || shortenAddress(selectedMerchant?.wallet)}</span></div>
                <Separator />
                <div className="flex justify-between text-base font-bold"><span>Amount to Pay</span><span className="text-primary">{Number(spendAmount).toFixed(4)} ETH</span></div>
              </div>
              <p className="text-xs text-muted-foreground">You will be prompted to sign this transaction in your wallet. This action cannot be undone.</p>
            </div>
          )}

          {/* Step 4: Result */}
          {spendStep === 4 && (
            <div className="flex flex-col items-center py-6 gap-4 text-center">
              {isConfirming && !spendSuccess ? (
                <>
                  <Loader2 className="w-12 h-12 animate-spin text-primary" />
                  <p className="font-semibold">Processing Transaction…</p>
                  <p className="text-sm text-muted-foreground">Please wait while your payment is confirmed on-chain.</p>
                </>
              ) : spendSuccess ? (
                <>
                  <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-8 h-8 text-emerald-500" />
                  </div>
                  <p className="font-bold text-xl">Payment Confirmed</p>
                  <p className="text-sm text-muted-foreground">
                    {Number(spendAmount).toFixed(4)} ETH sent to {selectedMerchant?.name || shortenAddress(selectedMerchant?.wallet)}.
                  </p>
                  <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">Completed</Badge>
                </>
              ) : null}
            </div>
          )}

          <DialogFooter className="flex items-center justify-between mt-2">
            <div>
              {spendStep > 0 && spendStep < 4 && (
                <Button variant="outline" onClick={() => setSpendStep((s) => s - 1)} disabled={isPending || isConfirming}>
                  Back
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              {spendStep < 4 && (
                <Button variant="ghost" onClick={() => setSpendOpen(false)} disabled={isPending || isConfirming}>
                  Cancel
                </Button>
              )}
              {spendStep === 0 && (
                <Button onClick={() => setSpendStep(1)}>
                  Choose Merchant <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              )}
              {spendStep === 1 && (
                <Button onClick={() => setSpendStep(2)} disabled={!selectedMerchant}>
                  Continue <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              )}
              {spendStep === 2 && (
                <Button
                  onClick={() => setSpendStep(3)}
                  disabled={!spendAmount || Number(spendAmount) <= 0 || Number(spendAmount) > maxSpend}
                >
                  Review <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              )}
              {spendStep === 3 && (
                <Button onClick={handleSpend} disabled={isPending || isConfirming}>
                  {isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirm in Wallet…</> :
                    isConfirming ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing…</> :
                      "Confirm Payment"}
                </Button>
              )}
              {spendStep === 4 && spendSuccess && (
                <Button onClick={() => setSpendOpen(false)}>Done</Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </DashboardLayout>
  );
}
