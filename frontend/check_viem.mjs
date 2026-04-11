import { createPublicClient, http } from 'viem';
import { hardhat } from 'viem/chains';
import { ABIS, CONTRACT_ADDRESSES } from './src/lib/contracts/config.ts';

const client = createPublicClient({
  chain: hardhat,
  transport: http('http://127.0.0.1:8545')
});

async function main() {
  try {
    const data = await client.readContract({
      address: CONTRACT_ADDRESSES.Treasury,
      abi: ABIS.Treasury,
      functionName: 'getStats'
    });
    console.log("Viem Output:", data);
    console.log("Is Array?", Array.isArray(data));
  } catch(e) {
    console.error(e);
  }
}
main();
