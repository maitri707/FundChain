# FundChain

FundChain is a blockchain-based platform designed to manage and track funds distribution using smart contracts. The project is organized into two main parts: the blockchain backend and the frontend web application.

## Project Structure

```
FundChain/
│
├── .env                # Environment variables
├── .env.example        # Example environment variables
├── LICENSE             # License file
├── package.json        # Project metadata and scripts
├── package-lock.json   # Dependency lock file
├── node_modules/       # Node.js dependencies
│
├── blockchain/         # Blockchain backend (Hardhat, Solidity contracts)
│   ├── artifacts/      # Compiled contract artifacts
│   ├── cache/          # Hardhat cache
│   ├── contracts/      # Solidity smart contracts
│   │   ├── BeneficiaryRegistry.sol
│   │   ├── MerchantRegistry.sol
│   │   ├── SchemeManager.sol
│   │   └── Treasury.sol
│   ├── deployments/    # Deployment info
│   ├── hardhat.config.js # Hardhat configuration
│   ├── scripts/        # Deployment scripts
│   │   └── deploy.js
│   └── test/           # Smart contract tests
│       └── FundChain.test.js
│
├── frontend/           # Next.js frontend application
│   ├── AGENTS.md       # Agent documentation
│   ├── CLAUDE.md       # Claude agent documentation
│   ├── components.json # Component metadata
│   ├── eslint.config.mjs # ESLint configuration
│   ├── next-env.d.ts   # Next.js type definitions
│   ├── next.config.ts  # Next.js configuration
│   ├── package.json    # Frontend dependencies and scripts
│   ├── postcss.config.mjs # PostCSS configuration
│   ├── public/         # Static assets
│   ├── src/            # Source code
│   │   ├── app/        # App directory (routing)
│   │   │   ├── admin/
│   │   │   ├── beneficiary/
│   │   │   ├── dashboard/
│   │   │   ├── merchant/
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/ # UI components
│   │   │   ├── dashboard-layout.tsx
│   │   │   ├── providers.tsx
│   │   │   └── ui/
│   │   ├── lib/        # Utilities and contract ABIs
│   │   │   ├── utils.ts
│   │   │   └── contracts/
│   │   │       ├── config.ts
│   │   │       └── abi/
│   │   │           ├── BeneficiaryRegistry.json
│   │   │           ├── MerchantRegistry.json
│   │   │           ├── SchemeManager.json
│   │   │           └── Treasury.json
│   ├── tsconfig.json  # TypeScript configuration
│   └── README.md      # Frontend documentation
```

## Getting Started

### Blockchain Backend
1. Navigate to the `blockchain` directory.
2. Install dependencies: `npm install`
3. Compile contracts: `npx hardhat compile`
4. Run tests: `npx hardhat test`
5. Deploy contracts: `npx hardhat run scripts/deploy.js --network localhost`

### Frontend
1. Navigate to the `frontend` directory.
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`

## License
See the [LICENSE](LICENSE) file for license information.
