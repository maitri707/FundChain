const ethers = require("ethers");
const fs = require("fs");

async function main() {
  const codeContent = fs.readFileSync("./src/lib/contracts/config.ts", "utf8");
  const treasuryAddress = codeContent.match(/Treasury:\s*"([^"]+)"/)[1];
  
  const abiContent = fs.readFileSync("./src/lib/contracts/abi/Treasury.json", "utf8");
  const abi = JSON.parse(abiContent).abi;

  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const contract = new ethers.Contract(treasuryAddress, abi, provider);

  console.log("Testing Treasury at", treasuryAddress);
  
  try {
    const stats = await contract.getStats();
    console.log("Stats from network:");
    console.log(stats);
    
    // Test if balance is right
    const rawBalance = await provider.getBalance(treasuryAddress);
    console.log("Raw provider balance:", rawBalance);
  } catch (error) {
    console.error("Error connecting to node:", error.message);
  }
}

main();
