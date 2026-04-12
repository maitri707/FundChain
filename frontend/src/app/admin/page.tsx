"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import {
  Plus, Search, Activity, DollarSign,
  Users as UsersIcon, FileCheck, ChevronRight, CheckCircle,
  Store, Loader2, UserPlus, Layers, ShieldCheck,
  ArrowRight, AlertTriangle, ArrowDownToLine, RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useConfig,
  usePublicClient,
} from "wagmi";
import { parseEther, formatEther } from "viem";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { readContract } from "@wagmi/core";
import {
  getPendingClaims, getClaims, updateClaim,
  type PendingClaim,
} from "@/lib/claims-store";
import {
  Clock, ExternalLink, FileImage, Receipt,
  XCircle, ThumbsUp, ThumbsDown,
} from "lucide-react";

const CATEGORY_MAP = ["Food", "Healthcare", "Education", "Housing", "Agriculture", "Energy", "General"];

function formatExpiry(ts: number): string {
  if (!ts) return "N/A";
  const diff = ts * 1000 - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days > 365) return `${Math.floor(days / 365)}y ${days % 365}d`;
  if (days > 30) return `${Math.floor(days / 30)} months`;
  return `${days} days`;
}

function shortenAddress(addr: string) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex items-center gap-2 mb-6 flex-wrap">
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

export default function AdminPage() {
  const publicClient = usePublicClient();
  const [schemes, setSchemes] = useState<any[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<any[]>([]);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [schemeSearch, setSchemeSearch] = useState("");

  // ── Pending bill claims ──
  const [pendingClaims, setPendingClaims] = useState<PendingClaim[]>([]);
  const [viewingClaim, setViewingClaim] = useState<PendingClaim | null>(null);
  const [claimDetailOpen, setClaimDetailOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [isApprovingClaim, setIsApprovingClaim] = useState(false);

  const [isCreateSchemeOpen, setIsCreateSchemeOpen] = useState(false);
  const [newSchemeParams, setNewSchemeParams] = useState({
    name: "", category: "0", amount: "0.1", budget: "10", expiryDays: "30",
  });

  const [isRegBenefOpen, setIsRegBenefOpen] = useState(false);
  const [newBenef, setNewBenef] = useState({ wallet: "", name: "", idHash: "" });

  // ── Ref for the claim being approved (for tx confirmed callback) ──
  const approveClaimRef = React.useRef<PendingClaim | null>(null);

  const [isRegMerchOpen, setIsRegMerchOpen] = useState(false);
  const [newMerch, setNewMerch] = useState({ wallet: "", name: "", businessType: "", location: "" });
  // tracks which wallet is being whitelisted so we can set its category after
  const whitelistingWalletRef = React.useRef<string>("");
  const [whitelistPhase, setWhitelistPhase] = useState<"idle" | "whitelisting" | "setting_category">("idle");

  // Deposit Treasury dialog
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState("1");

  // Allocation wizard
  const [allocStep, setAllocStep] = useState(0);
  const [allocSchemeId, setAllocSchemeId] = useState<string>("");
  const [allocBeneficiaries, setAllocBeneficiaries] = useState<string[]>([]);
  const [enrollIdx, setEnrollIdx] = useState(0);
  const [enrolledCount, setEnrolledCount] = useState(0);
  const [isAllocOpen, setIsAllocOpen] = useState(false);
  const [allocPhase, setAllocPhase] = useState<"idle" | "enrolling" | "allocating" | "done">("idle");

  // ── Refs to avoid stale closures in the tx-confirmed effect ──
  const allocPhaseRef = React.useRef(allocPhase);
  const enrollIdxRef = React.useRef(enrollIdx);
  const allocBenefRef = React.useRef(allocBeneficiaries);
  const allocSchemeRef = React.useRef(allocSchemeId);
  const whitelistPhaseRef = React.useRef(whitelistPhase);
  React.useEffect(() => { allocPhaseRef.current = allocPhase; }, [allocPhase]);
  React.useEffect(() => { enrollIdxRef.current = enrollIdx; }, [enrollIdx]);
  React.useEffect(() => { allocBenefRef.current = allocBeneficiaries; }, [allocBeneficiaries]);
  React.useEffect(() => { allocSchemeRef.current = allocSchemeId; }, [allocSchemeId]);
  React.useEffect(() => { whitelistPhaseRef.current = whitelistPhase; }, [whitelistPhase]);

  const { address } = useAccount();
  const config = useConfig();

  const { writeContract, writeContractAsync, data: hash, isPending, error: writeError, reset: resetWrite } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed, error: txError } = useWaitForTransactionReceipt({ hash });

  // Reset write state forcefully when closed
  useEffect(() => {
    if (!isAllocOpen) {
       setAllocPhase("idle");
       resetWrite();
    }
  }, [isAllocOpen, resetWrite]);

  useEffect(() => {
    if (writeError || txError) {
      toast.dismiss("tx");
      const msg = (writeError as any)?.shortMessage || writeError?.message || (txError as any)?.shortMessage || txError?.message || "Transaction failed";
      toast.error("Error: " + msg);
      
      if (allocPhase !== "idle") setAllocPhase("idle");
      if (whitelistPhase !== "idle") setWhitelistPhase("idle");
      if (isApprovingClaim) setIsApprovingClaim(false);
      resetWrite();
    }
  }, [writeError, txError]);


  // Expose detailed revert reasons to the UI instead of falling back to default MetaMask errors
  useEffect(() => {
    if (txError) {
      console.error("WAGMI FULL ERROR:", txError);
      const walkError = (err: any): any => err?.walk ? err.walk() : err;
      const rootError = walkError(txError);
      const reason = rootError?.cause?.reason || rootError?.details || txError.message || "Execution Reverted";
      toast.error(`Smart Contract Error: ${reason}`, { duration: 8000 });
    }
  }, [txError]);

  /* reads */
  const { data: statsData, refetch: refetchStats } = useReadContract({
    address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
    abi: ABIS.Treasury,
    functionName: "getStats",
    query: { refetchInterval: 2000 }
  }) as any;

  const { data: beneficiaryCount } = useReadContract({
    address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
    abi: ABIS.BeneficiaryRegistry,
    functionName: "beneficiaryCount",
    query: { refetchInterval: 2000 }
  });

  const { data: schemeCount } = useReadContract({
    address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
    abi: ABIS.SchemeManager,
    functionName: "schemeCount",
    query: { refetchInterval: 2000 }
  });

  const { data: merchantCount } = useReadContract({
    address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
    abi: ABIS.MerchantRegistry,
    functionName: "merchantCount",
    query: { refetchInterval: 2000 }
  });

  const fetchSchemes = useCallback(async () => {
    if (!schemeCount || Number(schemeCount) === 0) return setSchemes([]);
    const fetched: any[] = [];
    for (let i = 1; i <= Number(schemeCount); i++) {
      try {
        const s = await readContract(config, {
          address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
          abi: ABIS.SchemeManager,
          functionName: "getScheme",
          args: [BigInt(i)],
        });
        fetched.push(s);
      } catch { }
    }
    setSchemes(fetched);
  }, [schemeCount, config]);

  const fetchBeneficiaries = useCallback(async () => {
    try {
      const addrs = await readContract(config, {
        address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
        abi: ABIS.BeneficiaryRegistry,
        functionName: "getAllBeneficiaries",
        args: [],
      }) as string[];
      const details = await Promise.all(
        addrs.map((a) => readContract(config, {
          address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
          abi: ABIS.BeneficiaryRegistry,
          functionName: "getBeneficiary",
          args: [a],
        }))
      );
      setBeneficiaries(details);
    } catch { }
  }, [config]);

  const fetchMerchants = useCallback(async () => {
    try {
      const addrs = await readContract(config, {
        address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
        abi: ABIS.MerchantRegistry,
        functionName: "getAllMerchants",
        args: [],
      }) as string[];
      const details = await Promise.all(
        addrs.map((a) => readContract(config, {
          address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
          abi: ABIS.MerchantRegistry,
          functionName: "getMerchant",
          args: [a],
        }))
      );
      setMerchants(details);
    } catch { }
  }, [config]);

  useEffect(() => { fetchSchemes(); }, [fetchSchemes]);
  // Re-fetch when on-chain counts change (fixes list-disappears-on-refresh)
  useEffect(() => { fetchBeneficiaries(); }, [fetchBeneficiaries, beneficiaryCount]);
  useEffect(() => { fetchMerchants(); }, [fetchMerchants, merchantCount]);

  /* ─── tx confirmed handler — reads state via refs to avoid stale closures ─── */
  useEffect(() => {
    if (!isConfirmed) return;
    toast.dismiss("tx");

    const phase = allocPhaseRef.current;
    const idx   = enrollIdxRef.current;
    const benefs = allocBenefRef.current;
    const schemeId = allocSchemeRef.current;
    const wlPhase = whitelistPhaseRef.current;

    // ── Whitelist two-phase: whitelist → set GENERAL category ──
    if (wlPhase === "whitelisting") {
      const wallet = whitelistingWalletRef.current;
      setWhitelistPhase("setting_category");
      toast.loading("Activating merchant for all categories…", { id: "tx" });
      resetWrite();
      setTimeout(() => {
        // GENERAL = 6; enables merchant to accept any category payment
        writeContract({
          address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
          abi: ABIS.MerchantRegistry,
          functionName: "setMerchantCategory",
          args: [wallet as `0x${string}`, 6, true],
        });
      }, 300);
      return;
    }

    if (wlPhase === "setting_category") {
      toast.success("Merchant whitelisted & activated!");
      setWhitelistPhase("idle");
      whitelistingWalletRef.current = "";
      fetchMerchants();
      refetchStats();
      resetWrite();
      return;
    }

    // ── Allocation two-phase: enroll each beneficiary → allocate ──
    if (phase === "enrolling") {
      const processNextEnrollment = async (idxToProcess: number) => {
        if (idxToProcess < benefs.length) {
          setEnrolledCount(idxToProcess);
          setEnrollIdx(idxToProcess);
          toast.loading(`Enrolling beneficiary ${idxToProcess + 1} of ${benefs.length}…`, { id: "tx" });
          
          try {
            const isEnrolled = await readContract(config, {
              address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
              abi: ABIS.SchemeManager,
              functionName: "isEnrolled",
              args: [BigInt(schemeId), benefs[idxToProcess] as `0x${string}`],
            });

            if (isEnrolled) {
              // Skip to next immediately without a transaction
              processNextEnrollment(idxToProcess + 1);
            } else {
              resetWrite();
              setTimeout(() => {
                writeContract({
                  address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
                  abi: ABIS.SchemeManager,
                  functionName: "enrollBeneficiary",
                  args: [BigInt(schemeId), benefs[idxToProcess] as `0x${string}`],
                });
              }, 300);
            }
          } catch (e) {
             toast.error("Failed to check enrollment status.");
             setAllocPhase("idle");
          }
        } else {
          // all enrolled — now allocate
          setEnrolledCount(benefs.length);
          setAllocPhase("allocating");
          resetWrite();
          toast.loading("Allocating funds from Treasury…", { id: "tx" });
          setTimeout(() => {
            if (benefs.length === 1) {
              writeContract({
                address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
                abi: ABIS.Treasury,
                functionName: "allocateFunds",
                args: [BigInt(schemeId), benefs[0] as `0x${string}`],
              });
            } else {
              writeContract({
                address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
                abi: ABIS.Treasury,
                functionName: "batchAllocate",
                args: [BigInt(schemeId), benefs as `0x${string}`[]],
              });
            }
          }, 300);
        }
      };

      // Call the helper for the NEXT index!
      processNextEnrollment(idx + 1);
      return;
    }

    if (phase === "allocating") {
      toast.success("Allocation complete! Beneficiaries can now spend their funds.");
      setAllocPhase("done");
      setAllocStep(4);
      fetchSchemes();
      fetchBeneficiaries();
      refetchStats();
      resetWrite();
      return;
    }

    // ── Claim approved ──
    if (approveClaimRef.current) {
      const claim = approveClaimRef.current;
      updateClaim(claim.id, { status: "approved", txHash: hash || undefined });
      approveClaimRef.current = null;
      setIsApprovingClaim(false);
      setClaimDetailOpen(false);
      loadPendingClaims();
      refetchStats();
      toast.success("Payment approved and released to merchant!");
      resetWrite();
      return;
    }

    // generic success (scheme creation, deposit, beneficiary registration)
    toast.success("Transaction confirmed!");
    setIsCreateSchemeOpen(false);
    setIsRegBenefOpen(false);
    setIsRegMerchOpen(false);
    setIsDepositOpen(false);
    fetchSchemes();
    fetchBeneficiaries();
    fetchMerchants();
    refetchStats();
    resetWrite();
  }, [isConfirmed]);

  useEffect(() => {
    if (isConfirming) toast.loading("Transaction processing…", { id: "tx" });
  }, [isConfirming]);

  /* ─── handlers ─── */
  const handleCreateScheme = () => {
    if (!newSchemeParams.name) return toast.error("Scheme name is required");
    const expiry = Math.floor(Date.now() / 1000) + Number(newSchemeParams.expiryDays) * 86400;
    writeContract({
      address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
      abi: ABIS.SchemeManager,
      functionName: "createScheme",
      args: [newSchemeParams.name, "Welfare scheme", Number(newSchemeParams.category),
      parseEther(newSchemeParams.amount), parseEther(newSchemeParams.budget), BigInt(expiry)],
    });
  };

  const handleDeposit = () => {
    if (!depositAmount || Number(depositAmount) <= 0) return toast.error("Enter a valid amount");
    writeContract({
      address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
      abi: ABIS.Treasury,
      functionName: "depositFunds",
      value: parseEther(depositAmount),
    });
  };

  const handleRegisterBeneficiary = () => {
    if (!newBenef.wallet || !newBenef.name) return toast.error("Wallet and name required");
    writeContract({
      address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
      abi: ABIS.BeneficiaryRegistry,
      functionName: "registerBeneficiary",
      args: [newBenef.wallet as `0x${string}`, newBenef.name, newBenef.idHash || ""],
    });
  };

  const handleVerifyBeneficiary = (wallet: string) => {
    writeContract({
      address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
      abi: ABIS.BeneficiaryRegistry,
      functionName: "verifyBeneficiary",
      args: [wallet as `0x${string}`],
    });
  };

  const handleRegisterMerchant = () => {
    if (!newMerch.wallet || !newMerch.name) return toast.error("Wallet and name required");
    writeContract({
      address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
      abi: ABIS.MerchantRegistry,
      functionName: "registerMerchant",
      args: [newMerch.wallet as `0x${string}`, newMerch.name, newMerch.businessType || "", newMerch.location || ""],
    });
  };

  const handleWhitelistMerchant = (wallet: string) => {
    // Phase 1: whitelist; Phase 2 (auto): setMerchantCategory(GENERAL=6, true)
    whitelistingWalletRef.current = wallet;
    setWhitelistPhase("whitelisting");
    writeContract({
      address: CONTRACT_ADDRESSES.MerchantRegistry as `0x${string}`,
      abi: ABIS.MerchantRegistry,
      functionName: "whitelistMerchant",
      args: [wallet as `0x${string}`],
    });
  };

  /* Start the enroll → allocate chain */
  const handleStartAllocation = async () => {
    if (!allocSchemeId || allocBeneficiaries.length === 0) return;
    setAllocPhase("enrolling");
    toast.loading(`Enrolling beneficiary 1 of ${allocBeneficiaries.length}…`, { id: "tx" });

    const startEnrollmentLoop = async (startIndex: number) => {
      if (startIndex >= allocBeneficiaries.length) {
        // All were already enrolled, go straight to allocate
        setEnrolledCount(allocBeneficiaries.length);
        setAllocPhase("allocating");
        resetWrite();
        toast.loading("Allocating funds from Treasury…", { id: "tx" });
        if (allocBeneficiaries.length === 1) {
          writeContract({
            address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
            abi: ABIS.Treasury,
            functionName: "allocateFunds",
            args: [BigInt(allocSchemeId), allocBeneficiaries[0] as `0x${string}`],
          });
        } else {
          writeContract({
            address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
            abi: ABIS.Treasury,
            functionName: "batchAllocate",
            args: [BigInt(allocSchemeId), allocBeneficiaries as `0x${string}`[]],
          });
        }
        return;
      }

      setEnrollIdx(startIndex);
      setEnrolledCount(startIndex);
      toast.loading(`Enrolling beneficiary ${startIndex + 1} of ${allocBeneficiaries.length}…`, { id: "tx" });

      const isEnrolled = await readContract(config, {
          address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
          abi: ABIS.SchemeManager,
          functionName: "isEnrolled",
          args: [BigInt(allocSchemeId), allocBeneficiaries[startIndex] as `0x${string}`],
      });

      if (isEnrolled) {
        startEnrollmentLoop(startIndex + 1);
      } else {
        writeContract({
          address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
          abi: ABIS.SchemeManager,
          functionName: "enrollBeneficiary",
          args: [BigInt(allocSchemeId), allocBeneficiaries[startIndex] as `0x${string}`],
        });
      }
    };

    startEnrollmentLoop(0);
  };

  /* derived */
  const tbRaw = statsData ? ((statsData as any).balance ?? (statsData as any)[0] ?? BigInt(0)) : BigInt(0);
  const tcRaw = statsData ? ((statsData as any).txCount ?? (statsData as any)[5] ?? BigInt(0)) : BigInt(0);
  const treasuryBalance = Number(formatEther(tbRaw));
  const txCount = Number(tcRaw);
  const selectedScheme = schemes.find((s) => String(Number(s.id)) === allocSchemeId);
  const allocTotal = selectedScheme
    ? (Number(formatEther(selectedScheme.amountPerBeneficiary)) * allocBeneficiaries.length)
    : 0;
  const hasSufficientFunds = treasuryBalance >= allocTotal;
  const filteredSchemes = schemes.filter((s) => s.name?.toLowerCase().includes(schemeSearch.toLowerCase()));

  const openAllocDialog = () => {
    setAllocStep(0); setAllocSchemeId(""); setAllocBeneficiaries([]);
    setAllocPhase("idle"); setEnrollIdx(0); setEnrolledCount(0);
    setIsAllocOpen(true);
  };

  const loadPendingClaims = useCallback(() => {
    setPendingClaims(getPendingClaims());
  }, []);

  useEffect(() => { loadPendingClaims(); }, [loadPendingClaims]);

  const handleApproveClaim = async (claim: PendingClaim) => {
    setIsApprovingClaim(true);

    const isSigned = !!claim.signature && !!claim.deadline;
    const amount = parseEther(claim.requestedAmount);

    try {
      if (publicClient) {
        try {
          if (isSigned) {
            await publicClient.simulateContract({
              address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
              abi: ABIS.Treasury,
              functionName: "processPaymentWithSignature",
              args: [
                claim.beneficiaryWallet as `0x${string}`,
                claim.merchantWallet as `0x${string}`,
                amount,
                BigInt(claim.allocIdx),
                claim.billCID || "",
                BigInt(claim.deadline!),
                claim.signature as `0x${string}`
              ],
              account: address,
            });
          } else {
            // Admin release without signature
            await publicClient.simulateContract({
              address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
              abi: ABIS.Treasury,
              functionName: "processPayment",
              args: [
                claim.beneficiaryWallet as `0x${string}`,
                claim.merchantWallet as `0x${string}`,
                amount,
                BigInt(claim.allocIdx),
                claim.billCID || "",
              ],
              account: address,
            });
          }
        } catch (simError: any) {
          console.error("Contract Simulation failed:", simError);
          const genericMsg = simError.message || "";
          let reasonMsg = simError.shortMessage || "Unknown verification error";
          
          if (genericMsg.includes("ECDSAInvalidSignatureLength") || genericMsg.includes("ECDSAInvalidSignature")) {
              reasonMsg = "Cryptographic signature is corrupted or invalid.";
          } else if (genericMsg.includes("Allocation already exhausted") || reasonMsg.includes("Allocation already exhausted")) {
              reasonMsg = "This allocation has already been fully spent. Reject this claim.";
          } else if (genericMsg.includes("Allocation expired") || reasonMsg.includes("Allocation expired")) {
              reasonMsg = "This allocation has expired. Reject this claim.";
          } else if (genericMsg.includes("Allocation deactivated") || reasonMsg.includes("Allocation deactivated")) {
              reasonMsg = "This allocation is inactive. Reject this claim.";
          } else if (genericMsg.includes("Insufficient allocation balance") || reasonMsg.includes("Insufficient allocation balance")) {
              reasonMsg = "Not enough remaining balance in this allocation.";
          }

          toast.error("Verification Failed: " + reasonMsg);
          setIsApprovingClaim(false);
          return;
        }
      }

      if (isSigned) {
        writeContract({
          address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
          abi: ABIS.Treasury,
          functionName: "processPaymentWithSignature",
          args: [
            claim.beneficiaryWallet as `0x${string}`,
            claim.merchantWallet as `0x${string}`,
            amount,
            BigInt(claim.allocIdx),
            claim.billCID || "",
            BigInt(claim.deadline!),
            claim.signature as `0x${string}`
          ],
        });
      } else {
        writeContract({
          address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
          abi: ABIS.Treasury,
          functionName: "processPayment",
          args: [
            claim.beneficiaryWallet as `0x${string}`,
            claim.merchantWallet as `0x${string}`,
            amount,
            BigInt(claim.allocIdx),
            claim.billCID || "",
          ],
        });
      }
      
      // Store the claim being approved so we can update it on tx confirmation
      approveClaimRef.current = claim;
    } catch (e: any) {
      toast.error("Failed to initiate payment: " + e.message);
      setIsApprovingClaim(false);
    }
  };

  const handleRejectClaim = (claim: PendingClaim, reason: string) => {
    updateClaim(claim.id, { status: "rejected", rejectionReason: reason });
    loadPendingClaims();
    setClaimDetailOpen(false);
    toast.success("Claim rejected.");
  };

  /* ─── RENDER ─── */
  return (
    <DashboardLayout role="admin">

      {/* ═══ PENDING BILL CLAIMS ═══ */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" />
              Pending Bill Claims
              {pendingClaims.length > 0 && (
                <Badge className="ml-1">{pendingClaims.length}</Badge>
              )}
            </h2>
            <p className="text-sm text-muted-foreground">Review AI-verified merchant bills and release escrow funds.</p>
          </div>
          <Button variant="outline" size="sm" onClick={loadPendingClaims}>
            <RefreshCw className="w-3 h-3 mr-1" /> Refresh
          </Button>
        </div>

        {pendingClaims.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center border rounded-2xl bg-muted/10">
            <Receipt className="w-10 h-10 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No pending bill claims from merchants.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {pendingClaims.map((claim) => (
              <div key={claim.id} className="border rounded-2xl overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  {/* Bill thumbnail */}
                  {claim.billImageDataUrl && (
                    <div className="md:w-40 bg-muted/20 flex items-center justify-center p-3 shrink-0">
                      <img
                        src={claim.billImageDataUrl}
                        alt="Bill"
                        className="max-h-32 max-w-full object-contain rounded-lg"
                      />
                    </div>
                  )}

                  {/* Claim details */}
                  <div className="flex-1 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{claim.merchantName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{shortenAddress(claim.merchantWallet)}</p>
                      </div>
                      <p className="text-xl font-bold text-primary">{claim.requestedAmount} ETH</p>
                    </div>

                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Beneficiary</span><span className="font-mono text-xs">{shortenAddress(claim.beneficiaryWallet)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Category</span><Badge variant="outline" className="text-xs">{CATEGORY_MAP[claim.category]}</Badge></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Alloc Index</span><span className="text-xs font-mono">#{claim.allocIdx}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Submitted</span><span className="text-xs">{new Date(claim.submittedAt).toLocaleDateString()}</span></div>
                    </div>

                    {claim.signature ? (
                      <div className="p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 text-xs text-emerald-500">
                        <div className="flex items-center gap-2 font-semibold mb-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Authenticated via Cryptography
                        </div>
                        <p className="opacity-80">The beneficiary authorized this payment with a secure EIP-712 signature.</p>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg border border-amber-500/20 bg-amber-500/5 text-xs text-amber-500">
                        <div className="flex items-center gap-2 font-semibold mb-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Awaiting Admin Override
                        </div>
                        <p className="opacity-80">No beneficiary signature provided. Approve only if you have manually verified the bill.</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      {claim.billCID && !claim.billCID.startsWith("local_") && (
                        <a
                          href={`https://gateway.pinata.cloud/ipfs/${claim.billCID}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" /> View Bill on IPFS
                        </a>
                      )}
                      <div className="flex gap-2 ml-auto">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive border-destructive/30 hover:bg-destructive/5"
                          onClick={() => { setViewingClaim(claim); setRejectReason(""); setClaimDetailOpen(true); }}
                          disabled={isPending || isConfirming || isApprovingClaim}
                        >
                          <ThumbsDown className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleApproveClaim(claim)}
                          disabled={isPending || isConfirming || isApprovingClaim}
                        >
                          {isPending || isConfirming
                            ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> Processing…</>
                            : <><ThumbsUp className="w-3.5 h-3.5 mr-1" /> Approve & Release</>}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ═══ STATS ═══ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Treasury Balance", value: `${treasuryBalance.toFixed(4)} ETH`, icon: DollarSign },
          { label: "Active Schemes", value: schemeCount ? Number(schemeCount).toString() : "0", icon: Activity },
          { label: "Beneficiaries", value: beneficiaryCount ? Number(beneficiaryCount).toString() : "0", icon: UsersIcon },
          { label: "Total Transactions", value: txCount.toString(), icon: FileCheck },
        ].map((stat, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between pb-2">
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ─── Treasury low warning ─── */}
      {treasuryBalance === 0 && (
        <div className="flex items-start gap-3 p-4 mb-6 rounded-xl border border-amber-500/30 bg-amber-500/5 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-500">Treasury is empty</p>
            <p className="text-muted-foreground">You must deposit ETH into the Treasury before you can allocate funds to beneficiaries.</p>
            <Button size="sm" className="mt-2" onClick={() => setIsDepositOpen(true)}>
              <ArrowDownToLine className="w-3 h-3 mr-1" /> Deposit ETH Now
            </Button>
          </div>
        </div>
      )}

      {/* ═══ FUND TREASURY ═══ */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <ArrowDownToLine className="w-5 h-5 text-primary" /> Treasury Funding
            </h2>
            <p className="text-sm text-muted-foreground">Deposit ETH into the Treasury so funds can be allocated to beneficiaries.</p>
          </div>
          <Dialog open={isDepositOpen} onOpenChange={setIsDepositOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <ArrowDownToLine className="w-4 h-4 mr-1" /> Deposit ETH
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px]">
              <DialogHeader>
                <DialogTitle>Deposit ETH to Treasury</DialogTitle>
                <DialogDescription>Funds deposited here can be allocated to beneficiaries via schemes.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="bg-muted/30 rounded-xl p-3 text-sm flex justify-between">
                  <span className="text-muted-foreground">Current Balance</span>
                  <span className="font-bold">{treasuryBalance.toFixed(4)} ETH</span>
                </div>
                <div className="space-y-2">
                  <Label>Amount to Deposit (ETH)</Label>
                  <Input type="number" placeholder="1.0" min="0.01" step="0.01"
                    value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleDeposit} disabled={isPending || isConfirming} className="w-full">
                  {isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirm in Wallet…</> :
                    isConfirming ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Depositing…</> :
                      `Deposit ${depositAmount} ETH`}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </section>

      {/* ═══ ALLOCATE FUNDS ═══ */}
      <section id="allocate" className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" /> Allocate Funds
            </h2>
            <p className="text-sm text-muted-foreground">Enroll beneficiaries in a scheme and lock their welfare funds.</p>
          </div>
          <Button onClick={openAllocDialog} disabled={treasuryBalance === 0}>
            <Plus className="w-4 h-4 mr-2" /> New Allocation
          </Button>
        </div>

        <Dialog open={isAllocOpen} onOpenChange={(o) => { if (!isPending && !isConfirming) setIsAllocOpen(o); }}>
          <DialogContent className="sm:max-w-[560px]">
            <DialogHeader>
              <DialogTitle>Allocate Welfare Funds</DialogTitle>
              <DialogDescription>
                {allocPhase === "enrolling"
                  ? `Step 1 of 2: Enrolling beneficiaries (${enrolledCount}/${allocBeneficiaries.length} done)…`
                  : allocPhase === "allocating"
                    ? "Step 2 of 2: Allocating funds from Treasury…"
                    : allocPhase === "done"
                      ? "Allocation complete!"
                      : "Select a scheme and beneficiaries to fund."}
              </DialogDescription>
            </DialogHeader>

            {allocPhase === "idle" && (
              <StepIndicator steps={["Scheme", "Recipients", "Confirm"]} current={allocStep} />
            )}

            {/* Step 0: Select Scheme */}
            {allocStep === 0 && allocPhase === "idle" && (
              <div className="space-y-3">
                <Label>Choose an Active Welfare Scheme</Label>
                {schemes.filter((s) => s.active).length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No active schemes. Create one first.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {schemes.filter((s) => s.active).map((s, i) => (
                      <button
                        key={i}
                        onClick={() => setAllocSchemeId(String(Number(s.id)))}
                        className={`w-full text-left p-3 rounded-lg border transition-all ${allocSchemeId === String(Number(s.id)) ? "border-primary bg-primary/5" : "border-muted hover:border-primary/40"}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-sm">{s.name}</span>
                          <Badge variant="outline">{CATEGORY_MAP[s.category]}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatEther(s.amountPerBeneficiary)} ETH per person · Expires {formatExpiry(Number(s.expiryTimestamp))}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step 1: Select Beneficiaries */}
            {allocStep === 1 && allocPhase === "idle" && (
              <div className="space-y-3">
                <Label>Select Verified Beneficiaries</Label>
                {beneficiaries.filter((b: any) => b.verified && b.active).length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No verified beneficiaries. Register and verify first.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {beneficiaries.filter((b: any) => b.verified && b.active)
                      .map((b: any, i) => {
                        const addr = b.wallet as string;
                        const checked = allocBeneficiaries.includes(addr);
                        return (
                          <button key={i}
                            onClick={() => setAllocBeneficiaries((prev) =>
                              checked ? prev.filter((x) => x !== addr) : [...prev, addr]
                            )}
                            className={`w-full text-left p-3 rounded-lg border transition-all ${checked ? "border-primary bg-primary/5" : "border-muted hover:border-primary/40"}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-sm">{b.name || "Unnamed"}</span>
                              {checked && <CheckCircle className="w-4 h-4 text-primary" />}
                            </div>
                            <p className="text-xs text-muted-foreground font-mono">{shortenAddress(addr)}</p>
                          </button>
                        );
                      })}
                  </div>
                )}
                {allocBeneficiaries.length > 0 && (
                  <p className="text-sm text-primary font-medium">{allocBeneficiaries.length} selected</p>
                )}
              </div>
            )}

            {/* Step 2: Confirm with prereq check */}
            {allocStep === 2 && allocPhase === "idle" && selectedScheme && (
              <div className="space-y-4">
                <div className="bg-muted/30 rounded-xl p-4 space-y-3 text-sm">
                  <p className="font-semibold text-base">Allocation Summary</p>
                  <div className="flex justify-between"><span className="text-muted-foreground">Scheme</span><span className="font-medium">{selectedScheme.name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Category</span><Badge variant="outline">{CATEGORY_MAP[selectedScheme.category]}</Badge></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Per Recipient</span><span className="font-medium">{formatEther(selectedScheme.amountPerBeneficiary)} ETH</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Recipients</span><span className="font-medium">{allocBeneficiaries.length}</span></div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span>Total Required</span>
                    <span className={hasSufficientFunds ? "text-primary" : "text-destructive"}>{allocTotal.toFixed(4)} ETH</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Treasury Balance</span>
                    <span className={hasSufficientFunds ? "text-emerald-500" : "text-destructive"}>{treasuryBalance.toFixed(4)} ETH</span>
                  </div>
                </div>

                {!hasSufficientFunds && (
                  <div className="flex items-start gap-2 p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-sm text-destructive">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Insufficient treasury balance. <strong>Deposit more ETH first.</strong></span>
                  </div>
                )}

                {hasSufficientFunds && (
                  <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-3 text-xs text-blue-400 space-y-1">
                    <p className="font-semibold text-blue-300">What happens next:</p>
                    <p>1. Each beneficiary will be enrolled in the scheme ({allocBeneficiaries.length} tx)</p>
                    <p>2. Funds will be locked in the Treasury for each recipient (1 tx)</p>
                    <p className="text-muted-foreground pt-1">Approve each MetaMask popup as it appears.</p>
                  </div>
                )}
              </div>
            )}

            {/* In-progress phase */}
            {(allocPhase === "enrolling" || allocPhase === "allocating") && (
              <div className="flex flex-col items-center py-8 gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <div className="text-center">
                  <p className="font-semibold">
                    {allocPhase === "enrolling"
                      ? `Enrolling beneficiary ${enrolledCount + 1} of ${allocBeneficiaries.length}…`
                      : "Allocating funds from Treasury…"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">Approve each wallet popup as it appears.</p>
                </div>
              </div>
            )}

            {/* Done */}
            {allocPhase === "done" && (
              <div className="flex flex-col items-center py-6 gap-4 text-center">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-emerald-500" />
                </div>
                <p className="font-bold text-xl">Allocation Complete!</p>
                <p className="text-sm text-muted-foreground">
                  {allocBeneficiaries.length} beneficiary(s) funded from <strong>{selectedScheme?.name}</strong>.
                </p>
              </div>
            )}

            <DialogFooter className="flex items-center justify-between mt-2">
              <div>
                {allocStep > 0 && allocPhase === "idle" && (
                  <Button variant="outline" onClick={() => setAllocStep((s) => s - 1)}>Back</Button>
                )}
              </div>
              <div className="flex gap-2">
                {allocPhase === "idle" && allocStep < 3 && (
                  <Button variant="ghost" onClick={() => setIsAllocOpen(false)}>Cancel</Button>
                )}
                {allocPhase === "idle" && allocStep < 2 && (
                  <Button
                    onClick={() => setAllocStep((s) => s + 1)}
                    disabled={(allocStep === 0 && !allocSchemeId) || (allocStep === 1 && allocBeneficiaries.length === 0)}
                  >
                    Continue <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                )}
                {allocPhase === "idle" && allocStep === 2 && (
                  <Button onClick={handleStartAllocation} disabled={!hasSufficientFunds || isPending || isConfirming}>
                    Execute Allocation
                  </Button>
                )}
                {allocPhase === "done" && (
                  <Button onClick={() => setIsAllocOpen(false)}>Done</Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>

      {/* ═══ WELFARE SCHEMES ═══ */}
      <section id="schemes" className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" /> Welfare Schemes
            </h2>
            <p className="text-sm text-muted-foreground">Create and manage programmable fund schemes with category restrictions.</p>
          </div>
          <Dialog open={isCreateSchemeOpen} onOpenChange={setIsCreateSchemeOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <Plus className="w-4 h-4 mr-1" /> New Scheme
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle>Create Welfare Scheme</DialogTitle>
                <DialogDescription>Define the rules. Funds are locked in smart contracts once allocated.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">Name</Label>
                  <Input id="name" placeholder="e.g. COVID-19 Food Relief" className="col-span-3"
                    value={newSchemeParams.name} onChange={(e) => setNewSchemeParams({ ...newSchemeParams, name: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Category</Label>
                  <Select value={newSchemeParams.category} onValueChange={(v: string | null) => v && setNewSchemeParams({ ...newSchemeParams, category: v })}>
                    <SelectTrigger className="col-span-3"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORY_MAP.map((c, i) => <SelectItem key={i} value={String(i)}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Per Person</Label>
                  <Input type="number" className="col-span-3" value={newSchemeParams.amount}
                    onChange={(e) => setNewSchemeParams({ ...newSchemeParams, amount: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Total Budget</Label>
                  <Input type="number" className="col-span-3" value={newSchemeParams.budget}
                    onChange={(e) => setNewSchemeParams({ ...newSchemeParams, budget: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Expiry (Days)</Label>
                  <Input type="number" className="col-span-3" value={newSchemeParams.expiryDays}
                    onChange={(e) => setNewSchemeParams({ ...newSchemeParams, expiryDays: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreateScheme} disabled={isPending || isConfirming}>
                  {isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirm in Wallet…</> : "Create Scheme"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="border rounded-xl overflow-hidden">
          <div className="flex items-center space-x-2 px-4 py-3 border-b bg-muted/10">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search schemes…" className="border-none bg-transparent focus-visible:ring-0 px-0"
              value={schemeSearch} onChange={(e) => setSchemeSearch(e.target.value)} />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Scheme Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Per Person</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSchemes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No schemes yet. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                filteredSchemes.map((s, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell><Badge variant="outline">{CATEGORY_MAP[s.category]}</Badge></TableCell>
                    <TableCell>{formatEther(s.amountPerBeneficiary)} ETH</TableCell>
                    <TableCell>{formatEther(s.totalBudget)} ETH</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{formatExpiry(Number(s.expiryTimestamp))}</TableCell>
                    <TableCell><Badge variant={s.active ? "default" : "secondary"}>{s.active ? "Active" : "Closed"}</Badge></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* ═══ BENEFICIARY MANAGEMENT ═══ */}
      <section id="beneficiaries" className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <UsersIcon className="w-5 h-5 text-primary" /> Beneficiary Management
            </h2>
            <p className="text-sm text-muted-foreground">Register and verify beneficiaries for scheme eligibility.</p>
          </div>
          <Dialog open={isRegBenefOpen} onOpenChange={setIsRegBenefOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <UserPlus className="w-4 h-4 mr-1" /> Register
            </DialogTrigger>
            <DialogContent className="sm:max-w-[440px]">
              <DialogHeader>
                <DialogTitle>Register Beneficiary</DialogTitle>
                <DialogDescription>Add a new beneficiary wallet to the registry.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Wallet</Label>
                  <Input placeholder="0x…" className="col-span-3 font-mono text-xs" value={newBenef.wallet}
                    onChange={(e) => setNewBenef({ ...newBenef, wallet: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Full Name</Label>
                  <Input placeholder="e.g. Ravi Kumar" className="col-span-3" value={newBenef.name}
                    onChange={(e) => setNewBenef({ ...newBenef, name: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">ID Hash</Label>
                  <Input placeholder="Optional" className="col-span-3" value={newBenef.idHash}
                    onChange={(e) => setNewBenef({ ...newBenef, idHash: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleRegisterBeneficiary} disabled={isPending || isConfirming}>
                  {isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirm in Wallet…</> : "Register"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Wallet</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {beneficiaries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No beneficiaries registered yet.
                  </TableCell>
                </TableRow>
              ) : (
                beneficiaries.map((b: any, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{b.name || "—"}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{shortenAddress(b.wallet)}</TableCell>
                    <TableCell>
                      <Badge variant={b.verified ? "default" : "secondary"}>{b.verified ? "Verified" : "Unverified"}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={b.active ? "outline" : "destructive"}>{b.active ? "Active" : "Inactive"}</Badge>
                    </TableCell>
                    <TableCell>
                      {!b.verified && (
                        <Button size="sm" variant="outline" onClick={() => handleVerifyBeneficiary(b.wallet)} disabled={isPending || isConfirming}>
                          <ShieldCheck className="w-3 h-3 mr-1" /> Verify
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* ═══ MERCHANT MANAGEMENT ═══ */}
      <section id="merchants" className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Store className="w-5 h-5 text-primary" /> Merchant Management
            </h2>
            <p className="text-sm text-muted-foreground">Register and whitelist merchants to accept welfare payments.</p>
          </div>
          <Dialog open={isRegMerchOpen} onOpenChange={setIsRegMerchOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <Plus className="w-4 h-4 mr-1" /> Register
            </DialogTrigger>
            <DialogContent className="sm:max-w-[440px]">
              <DialogHeader>
                <DialogTitle>Register Merchant</DialogTitle>
                <DialogDescription>Add a verified merchant to accept welfare payments.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Wallet</Label>
                  <Input placeholder="0x…" className="col-span-3 font-mono text-xs" value={newMerch.wallet}
                    onChange={(e) => setNewMerch({ ...newMerch, wallet: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Business Name</Label>
                  <Input placeholder="e.g. Ramesh Groceries" className="col-span-3" value={newMerch.name}
                    onChange={(e) => setNewMerch({ ...newMerch, name: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Type</Label>
                  <Input placeholder="e.g. Grocery Store" className="col-span-3" value={newMerch.businessType}
                    onChange={(e) => setNewMerch({ ...newMerch, businessType: e.target.value })} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Location</Label>
                  <Input placeholder="City / District" className="col-span-3" value={newMerch.location}
                    onChange={(e) => setNewMerch({ ...newMerch, location: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleRegisterMerchant} disabled={isPending || isConfirming}>
                  {isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirm in Wallet…</> : "Register Merchant"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business Name</TableHead>
                <TableHead>Wallet</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {merchants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No merchants registered yet.
                  </TableCell>
                </TableRow>
              ) : (
                merchants.map((m: any, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{m.name || "—"}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{shortenAddress(m.wallet)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{m.businessType || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={m.whitelisted ? "default" : "secondary"}>{m.whitelisted ? "Whitelisted" : "Pending"}</Badge>
                    </TableCell>
                    <TableCell>
                      {!m.whitelisted && (
                        <Button size="sm" variant="outline" onClick={() => handleWhitelistMerchant(m.wallet)} disabled={isPending || isConfirming}>
                          <ShieldCheck className="w-3 h-3 mr-1" /> Whitelist
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* Reject Claim Dialog */}
      <Dialog open={claimDetailOpen} onOpenChange={setClaimDetailOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Reject Claim</DialogTitle>
            <DialogDescription>Provide a reason for rejecting this bill claim. The merchant will be notified.</DialogDescription>
          </DialogHeader>
          {viewingClaim && (
            <div className="space-y-4 py-2">
              <div className="bg-muted/30 rounded-xl p-3 text-sm">
                <p><span className="text-muted-foreground">Merchant:</span> {viewingClaim.merchantName}</p>
                <p><span className="text-muted-foreground">Amount:</span> {viewingClaim.requestedAmount} ETH</p>
              </div>
              <div className="space-y-1">
                <Label>Rejection Reason</Label>
                <Input
                  placeholder="e.g. Bill image unclear, amount doesn't match…"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setClaimDetailOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => viewingClaim && handleRejectClaim(viewingClaim, rejectReason)}
            >
              Reject Claim
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </DashboardLayout>
  );
}
