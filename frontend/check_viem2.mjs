import { createPublicClient, http } from 'viem';
import { hardhat } from 'viem/chains';
import fs from 'fs';

const configContent = fs.readFileSync('./src/lib/contracts/config.ts', 'utf8');
const treasuryAddress = configContent.match(/Treasury:\s*"([^"]+)"/)[1];
const abiContent = fs.readFileSync('./src/lib/contracts/abi/Treasury.json', 'utf8');
const abi = JSON.parse(abiContent).abi;

const client = createPublicClient({
  chain: hardhat,
  transport: http('http://127.0.0.1:8545')
});

async function main() {
  try {
    const data = await client.readContract({
      address: treasuryAddress,
      abi: abi,
      functionName: 'getStats'
    });
    console.log("Viem Output:", data);
    console.log("Is Array?", Array.isArray(data));
  } catch(e) {
    console.error("Error connecting to viem:", e);
  }
}
main();
