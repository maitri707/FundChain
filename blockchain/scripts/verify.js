/**
 * verify.js — Verify all deployed contracts on Etherscan (Sepolia)
 *
 * Usage:
 *   npx hardhat run scripts/verify.js --network sepolia
 *
 * Reads contract addresses from deployments/sepolia.json (written by deploy.js)
 */

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const deploymentPath = path.join(__dirname, "../deployments/sepolia.json");

  if (!fs.existsSync(deploymentPath)) {
    console.error("❌ deployments/sepolia.json not found.");
    console.error("   Run deploy first:  npm run deploy:sepolia");
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const { contracts } = deployment;

  console.log("🔍 Verifying contracts on Etherscan (Sepolia)...\n");

  // SchemeManager — no constructor args
  await verify("SchemeManager", contracts.SchemeManager, []);

  // BeneficiaryRegistry — no constructor args
  await verify("BeneficiaryRegistry", contracts.BeneficiaryRegistry, []);

  // MerchantRegistry — no constructor args
  await verify("MerchantRegistry", contracts.MerchantRegistry, []);

  // Treasury — constructor args: schemeManager, beneficiaryRegistry, merchantRegistry
  await verify("Treasury", contracts.Treasury, [
    contracts.SchemeManager,
    contracts.BeneficiaryRegistry,
    contracts.MerchantRegistry,
  ]);

  console.log("\n✅ Verification complete!");
  console.log(
    `View on Etherscan: https://sepolia.etherscan.io/address/${contracts.Treasury}`
  );
}

async function verify(name, address, constructorArgs) {
  console.log(`📋 Verifying ${name} at ${address} ...`);
  try {
    await hre.run("verify:verify", {
      address,
      constructorArguments: constructorArgs,
    });
    console.log(`   ✅ ${name} verified\n`);
  } catch (err) {
    if (err.message.toLowerCase().includes("already verified")) {
      console.log(`   ℹ️  ${name} already verified\n`);
    } else {
      console.error(`   ⚠️  ${name} verification failed: ${err.message}\n`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
