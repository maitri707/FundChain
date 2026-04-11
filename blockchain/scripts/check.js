const hre = require("hardhat");

async function main() {
  const Treasury = await hre.ethers.getContractAt("Treasury", "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9");
  console.log("Stats:", await Treasury.getStats());
  console.log("Balance:", await hre.ethers.provider.getBalance("0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9"));
}

main().catch(console.error);
