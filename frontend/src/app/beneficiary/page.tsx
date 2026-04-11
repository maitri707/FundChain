"use client";

import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import {
  Wallet, History, AlertCircle, CheckCircle,
  Clock, RefreshCw, ShieldCheck, Lock,
  XCircle, ExternalLink, FileText,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { useAccount, useReadContract, useConfig } from "wagmi";
import { formatEther } from "viem";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { readContract } from "@wagmi/core";
import { getClaimsByBeneficiary, type PendingClaim } from "@/lib/claims-store";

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

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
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
  const [schemeNames, setSchemeNames] = useState<Record<number, string>>({});
  const [txHistory, setTxHistory] = useState<any[]>([]);
<<<<<<< HEAD

  /* spend dialog state */
  const [spendOpen, setSpendOpen] = useState(false);
  const [spendStep, setSpendStep] = useState(0); // 0=allocation 1=merchant 2=amount 3=confirm 4=result
  const [selectedAllocIdx, setSelectedAllocIdx] = useState<number | null>(null);
  const [selectedMerchant, setSelectedMerchant] = useState<any | null>(null);
  const [spendAmount, setSpendAmount] = useState("");
  const [spendSuccess, setSpendSuccess] = useState(false);

  const { writeContract, data: hash, isPending, reset: resetWrite, error: txError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });
=======
  const [myClaims, setMyClaims] = useState<PendingClaim[]>([]);
>>>>>>> 5c3b65c05177c05fd64cb4caef74d6584cba6e32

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

<<<<<<< HEAD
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
=======
  /* fetch tx history */
>>>>>>> 5c3b65c05177c05fd64cb4caef74d6584cba6e32
  const fetchTxHistory = useCallback(async () => {
    const count = Number(txCount || 0);
    const history: any[] = [];
    for (let i = count; i >= Math.max(1, count - 20); i--) {
      try {
        const tx = await readContract(config, {
          address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
          abi: ABIS.Treasury,
          functionName: "getTransaction",
          args: [BigInt(i)],
        }) as any;
        if (tx.from?.toLowerCase() === address?.toLowerCase() ||
            tx.to?.toLowerCase() === address?.toLowerCase()) {
          history.push(tx);
        }
      } catch { }
    }
    setTxHistory(history);
  }, [txCount, address, config]);

  const loadMyClaims = useCallback(() => {
    if (!address) return;
    setMyClaims(getClaimsByBeneficiary(address));
  }, [address]);

  useEffect(() => { fetchSchemeNames(); }, [fetchSchemeNames]);
  useEffect(() => { fetchTxHistory(); }, [fetchTxHistory]);
  useEffect(() => { loadMyClaims(); }, [loadMyClaims]);

  const handleRefresh = () => {
    refetchAllocations();
    refetchAllAllocations();
    fetchTxHistory();
    loadMyClaims();
    toast.success("Refreshed");
  };

  /* ─── RENDER ─── */
  if (!isConnected) {
    return (
      <DashboardLayout role="beneficiary">
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <Wallet className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
          <p className="text-muted-foreground">Connect your wallet to view your welfare allocations.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="beneficiary">
      <div className="space-y-10">

        {/* Identity banner */}
        {beneficiaryInfo?.wallet && (
          <div className={`flex items-center gap-3 p-4 rounded-xl border text-sm ${
            beneficiaryInfo.verified
              ? "border-emerald-500/30 bg-emerald-500/5"
              : "border-amber-500/30 bg-amber-500/5"
          }`}>
            {beneficiaryInfo.verified
              ? <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              : <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />}
            <div>
              <span className="font-semibold">
                {beneficiaryInfo.verified ? beneficiaryInfo.name || "Verified Beneficiary" : "Identity not yet verified"}
              </span>
              <span className="text-muted-foreground ml-2">· {shortenAddress(address || "")}</span>
            </div>
<<<<<<< HEAD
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
=======
          </div>
        )}
>>>>>>> 5c3b65c05177c05fd64cb4caef74d6584cba6e32

        {/* How it works — escrow explanation */}
        <div className="p-4 rounded-xl border border-primary/20 bg-primary/5">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-primary">Your funds are held in escrow</p>
              <p className="text-sm text-muted-foreground mt-1">
                Your welfare funds are securely locked in the Treasury smart contract. When you purchase something from a registered merchant, <strong>they submit the bill</strong> for AI verification. Once the admin approves the bill, the ETH is released directly to the merchant. You never handle the ETH directly — this prevents misuse and ensures funds go to legitimate purchases.
              </p>
            </div>
          </div>
        </div>

        {/* ═══ ESCROW ALLOCATIONS ═══ */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" /> Your Escrow Funds
              </h2>
              <p className="text-sm text-muted-foreground">
                Funds locked in the Treasury for your welfare needs.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="w-3 h-3 mr-1" /> Refresh
            </Button>
          </div>

          {allocations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center border rounded-2xl bg-muted/10">
              <Lock className="w-12 h-12 text-muted-foreground mb-3" />
              <p className="font-medium">No active fund allocations</p>
              <p className="text-sm text-muted-foreground">Your administrator has not allocated any funds yet.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {allocations.map((alloc: any, i) => {
                const total = Number(formatEther(alloc.amount));
                const remaining = Number(formatEther(alloc.remaining));
                const spent = total - remaining;
                const pct = total > 0 ? Math.round((spent / total) * 100) : 0;
                const schemeName = schemeNames[Number(alloc.schemeId)] || `Scheme #${Number(alloc.schemeId)}`;

                return (
                  <Card key={i} className="border-primary/10">
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold">{schemeName}</p>
                          <Badge variant="outline" className="mt-1 text-xs">
                            {CATEGORY_MAP[Number(alloc.category)] || "General"} only
                          </Badge>
                        </div>
                        <Lock className="w-5 h-5 text-primary/40" />
                      </div>

                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-muted-foreground">Used: {spent.toFixed(4)} ETH</span>
                          <span className="font-medium">{remaining.toFixed(4)} ETH left</span>
                        </div>
                        <Progress value={pct} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1">Expires: {formatExpiry(Number(alloc.expiryTimestamp))}</p>
                      </div>

                      <div className="p-3 rounded-lg bg-muted/30 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground mb-1">How to use this fund:</p>
                        <p>1. Visit a registered <strong>{CATEGORY_MAP[Number(alloc.category)]}</strong> merchant</p>
                        <p>2. Make your purchase</p>
                        <p>3. The merchant submits the bill via FundChain</p>
                        <p>4. Admin approves → ETH released to merchant automatically</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* ═══ PENDING CLAIMS AGAINST YOUR FUNDS ═══ */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" /> Merchant Claims Against Your Funds
              </h2>
              <p className="text-sm text-muted-foreground">
                Bills submitted by merchants using your allocation.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={loadMyClaims}>
              <RefreshCw className="w-3 h-3 mr-1" /> Refresh
            </Button>
          </div>

          {myClaims.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center border rounded-2xl bg-muted/10">
              <FileText className="w-10 h-10 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No merchant bills submitted against your funds yet.</p>
            </div>
          ) : (
            <div className="border rounded-xl overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Merchant</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Bill</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {myClaims.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <p className="font-medium text-sm">{c.merchantName || "—"}</p>
                        <p className="text-xs text-muted-foreground font-mono">{shortenAddress(c.merchantWallet)}</p>
                      </TableCell>
                      <TableCell className="font-medium">{c.requestedAmount} ETH</TableCell>
                      <TableCell><Badge variant="outline">{CATEGORY_MAP[c.category] || "General"}</Badge></TableCell>
                      <TableCell>
                        {c.billCID && !c.billCID.startsWith("local_") ? (
                          <a href={`https://gateway.pinata.cloud/ipfs/${c.billCID}`} target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-primary hover:underline text-xs">
                            IPFS <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(c.submittedAt)}</TableCell>
                      <TableCell>
                        <Badge variant={
                          c.status === "approved" ? "default" :
                          c.status === "rejected" ? "destructive" : "secondary"
                        }>
                          {c.status === "approved" && <CheckCircle className="w-3 h-3 mr-1" />}
                          {c.status === "rejected" && <XCircle className="w-3 h-3 mr-1" />}
                          {c.status === "pending" && <Clock className="w-3 h-3 mr-1" />}
                          {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        {/* ═══ TRANSACTION HISTORY ═══ */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <History className="w-5 h-5 text-primary" /> Transaction History
            </h2>
            <Button variant="outline" size="sm" onClick={fetchTxHistory}>
              <RefreshCw className="w-3 h-3 mr-1" /> Refresh
            </Button>
          </div>

          {txHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center border rounded-2xl bg-muted/10">
              <History className="w-10 h-10 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No transactions found on this network.</p>
            </div>
          ) : (
            <div className="border rounded-xl overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>From / To</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Proof</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {txHistory.map((tx: any, i) => (
                    <TableRow key={i}>
                      <TableCell><Badge variant="outline">{tx.txType}</Badge></TableCell>
                      <TableCell>
                        <p className="font-mono text-xs">{shortenAddress(tx.from)}</p>
                        <p className="font-mono text-xs text-muted-foreground">→ {shortenAddress(tx.to)}</p>
                      </TableCell>
                      <TableCell className="font-medium">{formatEther(tx.amount)} ETH</TableCell>
                      <TableCell>
                        {tx.proofCID ? (
                          <a href={`https://gateway.pinata.cloud/ipfs/${tx.proofCID}`} target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-primary hover:underline text-xs">
                            IPFS <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(Number(tx.timestamp) * 1000).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric",
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

      </div>
    </DashboardLayout>
  );
}
