const hre = require("hardhat");
const fs = require("fs");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  // 1. Deploy SchemeManager
  console.log("\n📋 Deploying SchemeManager...");
  const SchemeManager = await hre.ethers.getContractFactory("SchemeManager");
  const schemeManager = await SchemeManager.deploy();
  await schemeManager.waitForDeployment();
  const schemeManagerAddr = await schemeManager.getAddress();
  console.log("   SchemeManager deployed to:", schemeManagerAddr);

  // 2. Deploy BeneficiaryRegistry
  console.log("\n👤 Deploying BeneficiaryRegistry...");
  const BeneficiaryRegistry = await hre.ethers.getContractFactory("BeneficiaryRegistry");
  const beneficiaryRegistry = await BeneficiaryRegistry.deploy();
  await beneficiaryRegistry.waitForDeployment();
  const beneficiaryRegistryAddr = await beneficiaryRegistry.getAddress();
  console.log("   BeneficiaryRegistry deployed to:", beneficiaryRegistryAddr);

  // 3. Deploy MerchantRegistry
  console.log("\n🏪 Deploying MerchantRegistry...");
  const MerchantRegistry = await hre.ethers.getContractFactory("MerchantRegistry");
  const merchantRegistry = await MerchantRegistry.deploy();
  await merchantRegistry.waitForDeployment();
  const merchantRegistryAddr = await merchantRegistry.getAddress();
  console.log("   MerchantRegistry deployed to:", merchantRegistryAddr);

  // 4. Deploy Treasury
  console.log("\n🏦 Deploying Treasury...");
  const Treasury = await hre.ethers.getContractFactory("Treasury");
  const treasury = await Treasury.deploy(
    schemeManagerAddr,
    beneficiaryRegistryAddr,
    merchantRegistryAddr
  );
  await treasury.waitForDeployment();
  const treasuryAddr = await treasury.getAddress();
  console.log("   Treasury deployed to:", treasuryAddr);

  // 5. Setup roles
  console.log("\n🔐 Setting up roles...");

  const ADMIN_ROLE = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("ADMIN_ROLE"));
  const TREASURY_ROLE = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("TREASURY_ROLE"));

  await beneficiaryRegistry.grantRole(TREASURY_ROLE, treasuryAddr);
  console.log("   ✅ Treasury granted TREASURY_ROLE on BeneficiaryRegistry");

  await merchantRegistry.grantRole(TREASURY_ROLE, treasuryAddr);
  console.log("   ✅ Treasury granted TREASURY_ROLE on MerchantRegistry");

  await schemeManager.grantRole(ADMIN_ROLE, treasuryAddr);
  console.log("   ✅ Treasury granted ADMIN_ROLE on SchemeManager");

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("🎉 DEPLOYMENT COMPLETE!");
  console.log("=".repeat(60));
  console.log(`\nSchemeManager:       ${schemeManagerAddr}`);
  console.log(`BeneficiaryRegistry: ${beneficiaryRegistryAddr}`);
  console.log(`MerchantRegistry:    ${merchantRegistryAddr}`);
  console.log(`Treasury:            ${treasuryAddr}`);
  console.log("\n" + "=".repeat(60));

  // Save deployment addresses
  const deploymentData = {
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    contracts: {
      SchemeManager: schemeManagerAddr,
      BeneficiaryRegistry: beneficiaryRegistryAddr,
      MerchantRegistry: merchantRegistryAddr,
      Treasury: treasuryAddr,
    },
    deployedAt: new Date().toISOString(),
  };

  const outputDir = "./deployments";
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(
    `${outputDir}/${hre.network.name}.json`,
    JSON.stringify(deploymentData, null, 2)
  );
  console.log(`\n📁 Deployment data saved to ${outputDir}/${hre.network.name}.json`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
