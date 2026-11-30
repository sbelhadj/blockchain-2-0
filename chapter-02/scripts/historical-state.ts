// Listing 2.10: ask one node for the same balance at four heights.
// A full node answers only for recent blocks; an archive node answers for all.
// Usage: RPC_URL=<endpoint> npx tsx scripts/historical-state.ts
import { JsonRpcProvider, formatEther } from "ethers";

const provider = new JsonRpcProvider(process.env.RPC_URL ?? "http://127.0.0.1:8545");
// The beacon chain deposit contract: an address every mainnet node knows.
const ADDRESS = "0x00000000219ab540356cBB839Cbe05303d7705Fa";
const latest = await provider.getBlockNumber();
// The last height is the first block after the Merge.
const heights = [latest, latest - 100, latest - 10_000, 15_537_394];

for (const h of heights) {
  try {
    const wei = await provider.getBalance(ADDRESS, h);
    console.log(`block ${h.toString().padStart(9)}  ${formatEther(wei)} ETH`);
  } catch (e) {
    const inner = (e as { error?: { message?: string } }).error?.message;
    const msg = inner ?? (e as Error).message;
    console.log(`block ${h.toString().padStart(9)}  refused: ${msg.slice(0, 70)}`);
  }
}
