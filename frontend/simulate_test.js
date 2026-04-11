const ethers = require("ethers");
const fs = require("fs");

async function main() {
  const codeContent = fs.readFileSync("./src/lib/contracts/config.ts", "utf8");
  
  const extractAddr = (name) => {
    const match = codeContent.match(new RegExp(`${name}:\\s*"([^"]+)"`));
    return match ? match[1] : null;
  };

  const schemeAddr = extractAddr("SchemeManager");
  const regAddr = extractAddr("BeneficiaryRegistry");
  const treasuryAddr = extractAddr("Treasury");

  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const signer = await provider.getSigner(0); // Account 0

  const schemeAbi = JSON.parse(fs.readFileSync("./src/lib/contracts/abi/SchemeManager.json", "utf8")).abi;
  const regAbi = JSON.parse(fs.readFileSync("./src/lib/contracts/abi/BeneficiaryRegistry.json", "utf8")).abi;
  const treasuryAbi = JSON.parse(fs.readFileSync("./src/lib/contracts/abi/Treasury.json", "utf8")).abi;

  const schemeManager = new ethers.Contract(schemeAddr, schemeAbi, signer);
  const beneficiaryRegistry = new ethers.Contract(regAddr, regAbi, signer);
  const treasury = new ethers.Contract(treasuryAddr, treasuryAbi, signer);

  console.log("Starting simulation diagnostic...\n");

  try {
    console.log("1. Creating Scheme...");
    const expiry = Math.floor(Date.now() / 1000) + 30 * 86400;
    const tx1 = await schemeManager.createScheme("Diagnostic Scheme", "Test", 0, ethers.parseEther("0.1"), ethers.parseEther("1.0"), expiry);
    await tx1.wait();
    console.log("✅ createScheme successful");
  } catch(e) {
    console.log("❌ createScheme failed:", e.reason || e.message);
    return;
  }

  const userWallet = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"; // Account 1 from Hardhat

  try {
    console.log("2. Registering Beneficiary...");
    const tx2 = await beneficiaryRegistry.registerBeneficiary(userWallet, "Test User", "hash");
    await tx2.wait();
    console.log("✅ registerBeneficiary successful");
  } catch(e) {
    if (!e.message.includes("Already registered")) {
      console.log("❌ registerBeneficiary failed:", e.reason || e.message);
      return;
    } else {
      console.log("✅ Beneficiary already registered");
    }
  }

  try {
    console.log("3. Verifying Beneficiary...");
    const tx3 = await beneficiaryRegistry.verifyBeneficiary(userWallet);
    await tx3.wait();
    console.log("✅ verifyBeneficiary successful");
  } catch(e) {
    console.log("❌ verifyBeneficiary failed:", e.reason || e.message);
    return;
  }

  try {
    console.log("4. Depositing into Treasury...");
    const tx4 = await treasury.depositFunds({ value: ethers.parseEther("5.0") });
    await tx4.wait();
    console.log("✅ depositFunds successful");
  } catch(e) {
    console.log("❌ depositFunds failed:", e.reason || e.message);
    return;
  }

  let schemeId = 1;
  try {
    console.log("5. Enrolling Beneficiary...");
    const tx5 = await schemeManager.enrollBeneficiary(schemeId, userWallet);
    await tx5.wait();
    console.log("✅ enrollBeneficiary successful");
  } catch(e) {
     console.log("❌ enrollBeneficiary failed:", e.reason || e.message);
  }

  try {
    console.log("6. Allocating Funds...");
    const tx6 = await treasury.allocateFunds(schemeId, userWallet);
    await tx6.wait();
    console.log("✅ allocateFunds successful");
  } catch(e) {
    console.log("❌ allocateFunds failed:", e.reason || e.message);
    return;
  }

  console.log("\nAll transactions simulated successfully via Ethers. No reverts found.");
}

main();
