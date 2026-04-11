"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import {
  Store, Loader2, CheckCircle, Wallet, ArrowDownToLine,
  AlertCircle, Upload, FileImage, PenTool, ExternalLink,
  Clock, XCircle, RefreshCw, ChevronRight, ArrowRight,
  ShieldCheck, Receipt,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import {
  useAccount, useReadContract, useWriteContract,
  useWaitForTransactionReceipt, useConfig, useSignTypedData,
} from "wagmi";
import { formatEther, parseEther } from "viem";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { readContract } from "@wagmi/core";
import {
  addClaim, generateClaimId, getClaimsByMerchant,
  updateClaim, type PendingClaim,
} from "@/lib/claims-store";

const CATEGORY_MAP = ["Food", "Healthcare", "Education", "Housing", "Agriculture", "Energy", "General"];

function shortenAddress(addr: string) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

function formatDate(ts: number) {
  if (!ts) return "—";
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function formatEth(ts: number) {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

type BillStep = 0 | 1 | 2 | 3 | 4; // beneficiary → select alloc → upload → ai review → confirm

export default function MerchantPage() {
  const { address, isConnected } = useAccount();
  const config = useConfig();

  const { data: merchantInfo, refetch: refetchMerchant } = useReadContract({
    address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
    abi: ABIS.MerchantRegistry,
    functionName: "getMerchant",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 2000 },
  }) as { data: any | undefined; refetch: () => void };

  /* local state */
  const [myClaims, setMyClaims] = useState<PendingClaim[]>([]);
  
  const { writeContract, data: hash, isPending, reset: resetWrite } = useWriteContract();
  const { signTypedDataAsync } = useSignTypedData();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  /* bill submission flow */
  const [billOpen, setBillOpen] = useState(false);
  const [billStep, setBillStep] = useState<BillStep>(0);
  const [beneficiaryAddr, setBeneficiaryAddr] = useState("");
  const [beneficiaryAllocations, setBeneficiaryAllocations] = useState<any[]>([]);
  const [selectedAllocIdx, setSelectedAllocIdx] = useState<number | null>(null);
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billPreview, setBillPreview] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const [billCID, setBillCID] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [beneficiarySignature, setBeneficiarySignature] = useState("");
  const [signatureDeadline, setSignatureDeadline] = useState(0);
  const [loadingAllocs, setLoadingAllocs] = useState(false);
  const [skipSignature, setSkipSignature] = useState(false);

  /* claim dialog */
  const [claimOpen, setClaimOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [activeMerchantWallet, setActiveMerchantWallet] = useState<string>("");
  const [activeMerchantName, setActiveMerchantName] = useState<string>("");

  const loadMyClaims = useCallback(() => {
    if (!address) return;
    setMyClaims(getClaimsByMerchant(address));
  }, [address]);

  useEffect(() => { loadMyClaims(); }, [loadMyClaims]);

  useEffect(() => {
    if (!isConfirmed) return;
    toast.dismiss("tx");
    toast.success("Funds claimed to your wallet!");
    setClaimOpen(false);
    refetchMerchant();
    resetWrite();
  }, [isConfirmed]);

  useEffect(() => {
    if (isConfirming) toast.loading("Processing claim…", { id: "tx" });
  }, [isConfirming]);

  const handleClaimFunds = () => {
    writeContract({
      address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
      abi: ABIS.Treasury,
      functionName: "claimMerchantFunds",
    });
  };

  /* ----- bill submission flow ----- */
  const resetBill = () => {
    setBillStep(0);
    setBeneficiaryAddr("");
    setBeneficiaryAllocations([]);
    setSelectedAllocIdx(null);
    setBillFile(null);
    setBillPreview("");
    setBillCID("");
    setPaymentAmount("");
    setBeneficiarySignature("");
    setSignatureDeadline(0);
    setSkipSignature(false);
  };

  const fetchBeneficiaryAllocations = async () => {
    if (!beneficiaryAddr.startsWith("0x") || beneficiaryAddr.length !== 42) {
      return toast.error("Enter a valid 0x… wallet address");
    }
    setLoadingAllocs(true);
    try {
      const allocs = await readContract(config, {
        address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
        abi: ABIS.BeneficiaryRegistry,
        functionName: "getAllocations",
        args: [beneficiaryAddr as `0x${string}`],
      }) as any[];
      const active = allocs
        .map((a, i) => ({ ...a, realIdx: i }))
        .filter((a) => a.active && Number(a.remaining) > 0 && Number(a.expiryTimestamp) * 1000 > Date.now());
      if (active.length === 0) {
        toast.error("No active allocations found for this beneficiary");
      } else {
        setBeneficiaryAllocations(active);
        setBillStep(1);
      }
    } catch (e) {
      toast.error("Could not fetch allocations. Check the address.");
    } finally {
      setLoadingAllocs(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Please upload an image file");
    setBillFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setBillPreview(ev.target?.result as string);
    reader.readAsDataURL(f);
    setBillStep(2);
  };

  const handleUploadBill = async () => {
    if (!billFile || !paymentAmount || isNaN(Number(paymentAmount)) || Number(paymentAmount) <= 0) {
      return toast.error("Please provide a valid bill and amount");
    }
    setIsUploading(true);
    let cid = "";

    try {
      const form = new FormData();
      form.append("file", billFile, billFile.name);
      const res = await fetch("/api/upload-ipfs", { method: "POST", body: form });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "IPFS API Error");
      }
      
      cid = data.cid;
      setBillCID(cid);
      toast.success("Bill pinned to IPFS ✓");
    } catch (e: any) {
      console.warn("IPFS error:", e.message);
      toast.error("IPFS upload failed, using local fallback");
      cid = `local_${Date.now()}`;
      setBillCID(cid);
    } finally {
      setIsUploading(false);
      setBillStep(3);
    }
  };

  const handleRequestSignature = async () => {
    if (!address || selectedAllocIdx === null) return;
    try {
      const alloc = beneficiaryAllocations[selectedAllocIdx];
      // Fetch nonce
      const currentNonce = await readContract(config, {
          address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
          abi: ABIS.Treasury,
          functionName: "nonces",
          args: [beneficiaryAddr as `0x${string}`],
      }) as bigint;

      // Deadline: 10 minutes from now
      const deadline = Math.floor(Date.now() / 1000) + 600;

      const domain = {
        name: "FundChain",
        version: "1",
        chainId: config.state.chainId,
        verifyingContract: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
      } as const;

      const types = {
        PaymentAuthorization: [
          { name: "beneficiary", type: "address" },
          { name: "merchant", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "allocationIndex", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ],
      } as const;

      const message = {
        beneficiary: beneficiaryAddr as `0x${string}`,
        merchant: activeMerchantWallet as `0x${string}`,
        amount: parseEther(paymentAmount),
        allocationIndex: BigInt(alloc.realIdx),
        nonce: currentNonce,
        deadline: BigInt(deadline),
      } as const;

      if (address.toLowerCase() !== beneficiaryAddr.toLowerCase()) {
        toast.warning(`Please switch your wallet to ${shortenAddress(beneficiaryAddr)} to sign.`);
        return; // Stop and wait for them to switch
      }

      const sig = await signTypedDataAsync({
        domain,
        types,
        primaryType: "PaymentAuthorization",
        message,
      });

      setSignatureDeadline(deadline);
      setBeneficiarySignature(sig);
      setBillStep(4);
      toast.success("Authorization signed successfully!");
    } catch (e: any) {
      toast.error("Signing failed: " + e.message);
    }
  };

  const handleSubmitClaim = () => {
        // Wait, address will be the beneficiary here! So we shouldn't require it to match anything specific.
    if (selectedAllocIdx === null || (!beneficiarySignature && !skipSignature) || !activeMerchantWallet) return;
    const alloc = beneficiaryAllocations[selectedAllocIdx];
    const claim: PendingClaim = {
      id: generateClaimId(),
      merchantWallet: activeMerchantWallet,
      merchantName: activeMerchantName || shortenAddress(activeMerchantWallet),
      beneficiaryWallet: beneficiaryAddr,
      beneficiaryName: "",
      allocIdx: alloc.realIdx,
      schemeId: Number(alloc.schemeId),
      category: Number(alloc.category),
      requestedAmount: paymentAmount,
      billCID,
      billImageDataUrl: billPreview,
      signature: skipSignature ? "" : beneficiarySignature,
      deadline: skipSignature ? 0 : signatureDeadline,
      status: "pending",
      submittedAt: Date.now(),
    };
    addClaim(claim);
    loadMyClaims();
    setBillOpen(false);
    resetBill();
    toast.success("Claim submitted! Awaiting admin approval.");
  };

  const pendingBalance = merchantInfo ? Number(formatEther(merchantInfo.pendingBalance || BigInt(0))) : 0;
  const totalEarned = merchantInfo ? Number(formatEther(merchantInfo.totalEarned || BigInt(0))) : 0;
  const totalClaimed = merchantInfo ? Number(formatEther(merchantInfo.totalClaimed || BigInt(0))) : 0;
  const isRegistered = !!merchantInfo?.wallet;
  const isWhitelisted = merchantInfo?.whitelisted;

  const selectedAlloc = selectedAllocIdx !== null ? beneficiaryAllocations[selectedAllocIdx] : null;

  /* ─── RENDER ─── */
  if (!isConnected) {
    return (
      <DashboardLayout role="merchant">
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <Wallet className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
          <p className="text-muted-foreground">Connect to access your merchant hub.</p>
        </div>
      </DashboardLayout>
    );
  }

  if (!isRegistered && !billOpen) {
    return (
      <DashboardLayout role="merchant">
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-muted/20">
          <Store className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Not Registered</h2>
          <p className="text-muted-foreground">Ask your welfare administrator to register your wallet as a merchant.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="merchant">

      {/* Whitelist warning */}
      {!isWhitelisted && (
        <div className="flex items-start gap-3 p-4 mb-6 rounded-xl border border-amber-500/30 bg-amber-500/5 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-500">Pending Whitelist</p>
            <p className="text-muted-foreground">Your account is registered but not yet whitelisted. Contact your admin.</p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Business", value: merchantInfo?.name || "—", sub: merchantInfo?.businessType },
          { label: "Ready to Claim", value: `${pendingBalance.toFixed(4)} ETH`, accent: pendingBalance > 0 },
          { label: "Total Earned", value: `${totalEarned.toFixed(4)} ETH` },
          { label: "Total Claimed", value: `${totalClaimed.toFixed(4)} ETH` },
        ].map((s, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
              <p className={`text-xl font-bold ${s.accent ? "text-emerald-400" : ""}`}>{s.value}</p>
              {s.sub && <p className="text-xs text-muted-foreground mt-0.5">{s.sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Primary action: Submit Bill */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" /> Submit Bill for Payment
            </h2>
            <p className="text-sm text-muted-foreground">
              Upload a bill image — our AI verifies it and the admin releases the funds.
            </p>
          </div>
          <Button onClick={() => { 
            if (address && merchantInfo) {
              setActiveMerchantWallet(address);
              setActiveMerchantName(merchantInfo.name);
            }
            resetBill(); setBillOpen(true); 
          }} disabled={!isWhitelisted}>
            <Upload className="w-4 h-4 mr-2" /> Submit Bill
          </Button>
        </div>

        {/* How it works */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { step: "1", icon: Wallet, label: "Enter Beneficiary", desc: "Paste the beneficiary's wallet address" },
            { step: "2", icon: Upload, label: "Upload & Amount", desc: "Upload the receipt and enter amount" },
            { step: "3", icon: PenTool, label: "Sign Auth", desc: "Beneficiary authorizes via signature" },
            { step: "4", icon: ShieldCheck, label: "Admin Approves", desc: "Admin releases ETH from Treasury to you" },
          ].map((s) => (
            <div key={s.step} className="p-3 rounded-xl border bg-muted/10 text-sm">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">{s.step}</div>
                <s.icon className="w-4 h-4 text-primary" />
                <span className="font-medium">{s.label}</span>
              </div>
              <p className="text-xs text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Claim pending balance */}
      {pendingBalance > 0 && (
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <ArrowDownToLine className="w-5 h-5 text-emerald-400" /> Claim Your Earnings
              </h2>
              <p className="text-sm text-muted-foreground">
                Admin-approved payments are waiting in the Treasury — withdraw them now.
              </p>
            </div>
            <Button onClick={() => setClaimOpen(true)}>
              Claim {pendingBalance.toFixed(4)} ETH
            </Button>
          </div>
        </section>
      )}

      {/* My submitted claims */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" /> My Submitted Claims
          </h2>
          <Button variant="outline" size="sm" onClick={loadMyClaims}>
            <RefreshCw className="w-3 h-3 mr-1" /> Refresh
          </Button>
        </div>
        <div className="border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Beneficiary</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Bill (IPFS)</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myClaims.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No claims submitted yet. Submit a bill to get started.
                  </TableCell>
                </TableRow>
              ) : myClaims.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-xs">{shortenAddress(c.beneficiaryWallet)}</TableCell>
                  <TableCell className="font-medium">{c.requestedAmount} ETH</TableCell>
                  <TableCell><Badge variant="outline">{CATEGORY_MAP[c.category] || "General"}</Badge></TableCell>
                  <TableCell>
                    {c.billCID && !c.billCID.startsWith("local_") ? (
                      <a href={`https://gateway.pinata.cloud/ipfs/${c.billCID}`} target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-primary hover:underline text-xs">
                        View <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : <span className="text-xs text-muted-foreground">Local</span>}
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
      </section>

      {/* ─── Bill Submission Dialog ─── */}
      <Dialog open={billOpen} onOpenChange={(o) => { if (!isUploading) setBillOpen(o); }}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" /> Submit Bill for Payment
            </DialogTitle>
            <DialogDescription>
              {["Enter beneficiary wallet", "Select allocation", "Upload bill & amount", "Beneficiary authorization", "Confirm"][billStep]}
            </DialogDescription>
          </DialogHeader>

          {/* Step indicator */}
          <div className="flex items-center gap-1 mb-4">
            {[0,1,2,3,4].map((s) => (
              <React.Fragment key={s}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                  s < billStep || (s === 3 && skipSignature) ? "bg-primary border-primary text-primary-foreground" :
                  s === billStep ? "border-foreground" : "border-muted-foreground text-muted-foreground"
                }`}>
                  {s < billStep || (s === 3 && skipSignature) ? <CheckCircle className="w-3 h-3" /> : s + 1}
                </div>
                {s < 4 && <div className={`flex-1 h-0.5 ${s < billStep ? "bg-primary" : "bg-muted"}`} />}
              </React.Fragment>
            ))}
          </div>

          {/* Step 0: Beneficiary address */}
          {billStep === 0 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Beneficiary Wallet Address</Label>
                <Input
                  placeholder="0x…"
                  className="font-mono text-sm"
                  value={beneficiaryAddr}
                  onChange={(e) => setBeneficiaryAddr(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Ask the beneficiary for their wallet address. This identifies whose escrow funds to claim.
                </p>
              </div>
            </div>
          )}

          {/* Step 1: Select allocation */}
          {billStep === 1 && (
            <div className="space-y-3">
              <Label>Select the Beneficiary&apos;s Active Allocation</Label>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {beneficiaryAllocations.map((a, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedAllocIdx(i)}
                    className={`w-full text-left p-3 rounded-lg border transition-all ${
                      selectedAllocIdx === i ? "border-primary bg-primary/5" : "border-muted hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Scheme #{Number(a.schemeId)}</span>
                      <Badge variant="outline">{CATEGORY_MAP[a.category] || "General"}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Remaining: {formatEther(a.remaining)} ETH · Expires {new Date(Number(a.expiryTimestamp) * 1000).toLocaleDateString()}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Upload bill */}
          {billStep === 2 && (
            <div className="space-y-4">
              <div
                className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileRef.current?.click()}
              >
                {billPreview ? (
                  <img src={billPreview} alt="Bill preview" className="max-h-48 mx-auto rounded-lg object-contain" />
                ) : (
                  <>
                    <FileImage className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                    <p className="font-medium">Click to upload bill image</p>
                    <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WEBP · Any receipt or invoice</p>
                  </>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
              </div>
              {billPreview && (
                <Button variant="outline" size="sm" className="w-full" onClick={() => fileRef.current?.click()}>
                  <Upload className="w-4 h-4 mr-2" /> Change Image
                </Button>
              )}
              <div className="space-y-1 mt-4">
                <Label className="text-xs">Claim Amount (ETH)</Label>
                <Input type="number" step="0.001" placeholder="0.1" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} className="text-sm" />
              </div>
            </div>
          )}

          {/* Step 3: Require Signature */}
          {billStep === 3 && selectedAlloc && (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-xl p-4 space-y-3 text-sm">
                <p className="font-semibold">Review Request</p>
                <div className="flex justify-between"><span className="text-muted-foreground">Beneficiary</span><span className="font-mono text-xs">{shortenAddress(beneficiaryAddr)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-bold text-primary">{paymentAmount} ETH</span></div>
                {billCID && !billCID.startsWith("local_") && (
                  <a href={`https://gateway.pinata.cloud/ipfs/${billCID}`} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                    View Uploaded Bill <ExternalLink className="w-3 h-3 inline" />
                  </a>
                )}
              </div>
              <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-sm text-amber-500">
                <p className="font-semibold mb-1 flex items-center gap-1"><AlertCircle className="w-4 h-4" /> Beneficiary Signature</p>
                <p className="text-xs">Normally, the beneficiary ({shortenAddress(beneficiaryAddr)}) signs to authorize. In Demo Mode, you can skip this and let the Admin verify and release funds directly.</p>
              </div>
              <Button 
                variant="outline" 
                className="w-full border-amber-500/30 text-amber-500 hover:bg-amber-500/5"
                onClick={() => { setSkipSignature(true); setBillStep(4); }}
              >
                Skip Signature (Demo Mode)
              </Button>
            </div>
          )}

          {/* Step 4: Confirm */}
          {billStep === 4 && (beneficiarySignature || skipSignature) && selectedAlloc && (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-xl p-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                    <p className="font-semibold">Claim Summary</p>
                    {skipSignature ? (
                         <Badge variant="secondary" className="bg-amber-500/10 text-amber-500 border-amber-500/20">Admin Release</Badge>
                    ) : (
                         <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Signed Auth</Badge>
                    )}
                </div>
                <div className="flex justify-between"><span className="text-muted-foreground">Beneficiary</span><span className="font-mono text-xs">{shortenAddress(beneficiaryAddr)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Category</span><Badge variant="outline">{CATEGORY_MAP[Number(selectedAlloc.category)]}</Badge></div>
                <Separator />
                <div className="flex justify-between text-base font-bold">
                  <span>Amount Requested</span>
                  <span className="text-primary">{paymentAmount} ETH</span>
                </div>
              </div>
              <div className={`rounded-lg p-3 text-xs ${skipSignature ? "bg-amber-500/5 border border-amber-500/20 text-amber-500" : "bg-blue-500/5 border border-blue-500/20 text-blue-400"}`}>
                <p className={`font-semibold mb-1 ${skipSignature ? "text-amber-500" : "text-blue-300"}`}>What happens next:</p>
                {skipSignature ? (
                  <>
                    <p>1. Claim submitted to admin WITHOUT a signature.</p>
                    <p>2. Admin manually verifies the bill and releases funds from Treasury.</p>
                  </>
                ) : (
                  <>
                    <p>1. Claim submitted with your bill and the cryptographic signature.</p>
                    <p>2. Admin verifies and confirms the valid authorization.</p>
                  </>
                )}
                <p>3. Funds appear in your Pending Balance for withdrawal.</p>
              </div>
            </div>
          )}

          <DialogFooter className="flex items-center justify-between mt-2">
            <div>
              {billStep > 0 && billStep < 3 && (
                <Button variant="outline" onClick={() => setBillStep((s) => (s - 1) as BillStep)}>Back</Button>
              )}
            </div>
            <div className="flex gap-2">
              {billStep === 0 && (
                <>
                  <Button variant="ghost" onClick={() => setBillOpen(false)}>Cancel</Button>
                  <Button onClick={fetchBeneficiaryAllocations} disabled={loadingAllocs}>
                    {loadingAllocs ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    Continue <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </>
              )}
              {billStep === 1 && (
                <Button onClick={() => setBillStep(2)} disabled={selectedAllocIdx === null}>
                  Continue <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              )}
              {billStep === 2 && (
                <Button onClick={handleUploadBill} disabled={!billFile || isUploading || !paymentAmount}>
                  {isUploading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading to IPFS…</> :
                   <><Upload className="w-4 h-4 mr-2" /> Upload & Continue</>}
                </Button>
              )}
              {billStep === 3 && (
                <>
                  <Button variant="ghost" onClick={() => setBillOpen(false)}>Cancel</Button>
                  <Button onClick={handleRequestSignature}><PenTool className="w-4 h-4 mr-2" /> Request Signature <ChevronRight className="w-4 h-4 ml-1" /></Button>
                </>
              )}
              {billStep === 4 && (
                <Button onClick={handleSubmitClaim}>
                  <CheckCircle className="w-4 h-4 mr-2" /> Submit Claim
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Claim funds dialog */}
      <Dialog open={claimOpen} onOpenChange={setClaimOpen}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Claim Your Earnings</DialogTitle>
            <DialogDescription>Withdraw admin-approved payments from the Treasury to your wallet.</DialogDescription>
          </DialogHeader>
          <div className="bg-muted/20 rounded-xl p-4 text-center my-2">
            <p className="text-sm text-muted-foreground">Available to claim</p>
            <p className="text-3xl font-bold text-emerald-400 my-1">{pendingBalance.toFixed(4)} ETH</p>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={handleClaimFunds} disabled={isPending || isConfirming}>
              {isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirm in Wallet…</> :
               isConfirming ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing…</> :
               `Claim ${pendingBalance.toFixed(4)} ETH`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </DashboardLayout>
  );
}
