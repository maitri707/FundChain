const hre = require("hardhat");

async function main() {
  const [deployer, user1, merchant] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);
  
  const schemeManager = await hre.ethers.getContractAt("SchemeManager", "0x5FbDB2315678afecb367f032d93F642f64180aa3");
  const treasury = await hre.ethers.getContractAt("Treasury", "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9");

  try {
    console.log("Simulating depositFunds...");
    await treasury.depositFunds({ value: hre.ethers.parseEther("1.0") });
    console.log("depositFunds SUCCESS");
  } catch(e) { console.error("depositFunds FAILED:", e.message); }

  try {
    console.log("Simulating createScheme...");
    const expiry = Math.floor(Date.now() / 1000) + 30 * 86400;
    await schemeManager.createScheme("Test", "Test", 0, hre.ethers.parseEther("0.1"), hre.ethers.parseEther("1.0"), expiry);
    console.log("createScheme SUCCESS");
  } catch(e) { console.error("createScheme FAILED:", e.message); }

}

main().catch(console.error);
