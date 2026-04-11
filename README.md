# <img src="frontend/public/icon.png" width="50" alt="FundChain Logo" align="absmiddle" /> FundChain: Programmable Welfare Distribution System

**Description:** Government welfare schemes often face massive inefficiencies, delays, and corruption in fund distribution due to manual processing, lack of transparency, and poor beneficiary verification.

**Objective:** To develop a blockchain-based programmable system that ensures transparent, automated, and corruption-free welfare distribution.

**Expected Impact:**
- **Efficient Delivery**: Ensures efficient, fast, and corruption-free welfare delivery.
- **Enhanced Trust**: Builds public trust through absolute financial transparency.
- **Reduced Overhead**: Reduces administrative overhead and manual processing errors.

---

## 💡 System Summary

**FundChain ensures:**
- 🎯 Targeted welfare delivery
- 🔒 Rule-based fund usage
- 📊 Transparent and auditable transactions
- 🚫 Zero misuse

### 🚀 Key Innovation: Traditional Welfare vs FundChain

| Traditional Welfare | FundChain |
|---------------------|-----------|
| Cash can be misused | Funds are restricted by rules |
| No spending control | Smart contract enforces usage |
| Low transparency | Fully auditable on blockchain |

---

## 📌 Scenario Context

The government wants to distribute ₹5,000 worth of food assistance to flood victims, ensuring the funds can only be spent at approved grocery stores. 

The beneficiary cannot directly transfer money to the merchant. Instead, the merchant submits a bill as proof to a verification vision engine (powered by Gemini AI for efficient image verification). Once the bill is approved, the admin releases the ETH and transfers the required amount (extracted from the bill) to the merchant. **The beneficiary does not have direct access to the ETH funds**, as the process is controlled through a verification engine utilizing the concept of an escrow smart contract.

---

## 👥 The 3 Roles

| Role | Who they are | Responsibilities |
| :--- | :--- | :--- |
| 🏛 **Admin** | Government / NGO officer | Manages funds, creates schemes, verifies users, approves claims |
| 👤 **Beneficiary** | Flood victim (e.g., Raj) | Receives allocation and authorizes spending |
| 🏪 **Merchant** | Grocery store (e.g., Sharma Ji) | Submits bills/proof and receives payments |

---

## 🔄 Step-by-Step Workflow

### 🏛 Admin Actions
1. **Deposit Funds**: Admin deposits ETH into the Treasury Smart Contract (welfare budget).
2. **Create Welfare Scheme**:
   - Scheme: “Flood Relief Food Scheme”
   - 🏷 Category: Food only
   - 💰 Amount per person: 0.1 ETH
   - ⏳ Expiry: 30 days
3. **Register Beneficiary**: Add Raj’s wallet address and verify eligibility. ✅ Raj is approved.
4. **Whitelist Merchant**: Register Sharma Ji’s store wallet and approve as a Food-category merchant. ✅ Merchant authorized.
5. **Allocate Funds**: Admin selects the scheme and Raj, confirms an allocation value, and executes the transaction (MetaMask approvals). ✅ Funds are locked in the contract for Raj, restricted to Food merchants only.

### 👤 Beneficiary — Raj’s Experience
**Dashboard view:** Flood Relief Food Scheme | 💰 0.1 ETH available | 🏷️ Food merchants only | ⏳ Expires in 29 days

**Spending Flow:**
1. Clicks **Spend Funds**.
2. Sees only approved Food merchants.
3. Selects Sharma Ji’s store and enters amount: 0.05 ETH.
4. Confirms and **submits a spend transaction via their wallet**.
✅ Authorized on-chain transaction provided.

### 🏪 Merchant — Sharma Ji’s Experience
**Submission Flow (Proof of Utilization):**
1. Click **Submit Bill**.
2. Enter beneficiary address and select allocation.
3. Upload any receipt/bill image (Stored on IPFS / yields CID).
4. Wait for Gemini AI analysis.
5. Submit claim.

**Admin Verification Role:**
- Admin sees claim in "Pending Bill Claims" at top of dashboard (Bill image + AI report + IPFS link).
- Contract verifies: Valid allocation, Approved merchant, Valid CID proof.
- Click **"Approve & Release"** → MetaMask popup.
✅ ETH released from Escrow to the merchant's wallet natively.

---

## 🔐 Smart Contract Enforcement
- ❌ Cannot spend more than allocated amount.
- ❌ Cannot pay non-whitelisted merchants.
- ❌ Cannot spend outside category (e.g., clothing).
- ✅ Only valid merchants are selectable.

---

## 🛠 Technology Stack

### Frontend Application
- **Next.js & React**: Utilizing dynamic dashboard architectures.
- **Recharts**: Used for rendering the Impact Analytics and Market Intelligence charts for admin dashboard.
- **Google Generative AI (Gemini)**: Used for verifying proof of utilization bills via AI image analysis.

### Blockchain & Smart Contracts
- **Solidity 0.8.28**: The language used for the Treasury, Registry, and Scheme smart contracts.
- **Hardhat**: The development environment for compiling, deploying, and testing contracts on a local node.
- **Ethers.js (v6) & Viem/Wagmi**: The primary libraries for interacting with Ethereum providers and managing wallet connections.
- **OpenZeppelin**: Industry-standard library used for implementing Role-based Access Control and Reentrancy protection.
- **JavaScript/TypeScript**: Used for deployment scripts, frontend application, and test suites.

### Core Web3 & Decentralized Protocols
- **IPFS (Conceptual / Pinata)**: The system generates and references IPFS Content Identifiers (CIDs) for verifiable decentralized storage proofs.

---

## 🚀 Getting Started

### 1. Blockchain Backend
1. Navigate to the `blockchain` directory.
2. Install dependencies: `npm install`
3. Compile contracts: `npx hardhat compile`
4. Run tests: `npx hardhat test`
5. Deploy contracts: `npx hardhat run scripts/deploy.js --network localhost`

### 2. Frontend Web App
1. Navigate to the `frontend` directory.
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`
