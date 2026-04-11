// Claims store — persisted in localStorage
// Shared between merchant, beneficiary, and admin portals

export interface AIAnalysis {
  extractedAmount: string;   // in ETH
  lineItems: string[];
  merchantNameDetected: string;
  category: string;
  confidence: number;        // 0-100
  approved: boolean;
  reason: string;
}

export interface PendingClaim {
  id: string;
  merchantWallet: string;
  merchantName: string;
  beneficiaryWallet: string;
  beneficiaryName: string;
  allocIdx: number;          // index in getAllocations array (for processPayment)
  schemeId: number;
  category: number;          // 0-6 matching contract enum
  requestedAmount: string;   // ETH string, from AI extraction
  billCID: string;           // IPFS CID
  billImageDataUrl: string;  // base64 preview for admin UI
  aiAnalysis: AIAnalysis;
  status: "pending" | "approved" | "rejected";
  submittedAt: number;       // unix ms
  txHash?: string;
  rejectionReason?: string;
}

const KEY = "fundchain_pending_claims";

function load(): PendingClaim[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function save(claims: PendingClaim[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(claims));
}

export function getClaims(): PendingClaim[] {
  return load();
}

export function getClaimsByMerchant(wallet: string): PendingClaim[] {
  return load().filter((c) => c.merchantWallet.toLowerCase() === wallet.toLowerCase());
}

export function getClaimsByBeneficiary(wallet: string): PendingClaim[] {
  return load().filter((c) => c.beneficiaryWallet.toLowerCase() === wallet.toLowerCase());
}

export function getPendingClaims(): PendingClaim[] {
  return load().filter((c) => c.status === "pending");
}

export function addClaim(claim: PendingClaim): void {
  const claims = load();
  claims.unshift(claim);
  save(claims);
}

export function updateClaim(id: string, patch: Partial<PendingClaim>): void {
  const claims = load().map((c) => (c.id === id ? { ...c, ...patch } : c));
  save(claims);
}

export function getClaimById(id: string): PendingClaim | undefined {
  return load().find((c) => c.id === id);
}

export function generateClaimId(): string {
  return `claim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
