// Listing 2.9: follow one transaction from inclusion to finality.
// Usage: RPC_URL=<Sepolia endpoint> TX=0x... npx tsx scripts/finality-watch.ts
import { JsonRpcProvider } from "ethers";

const provider = new JsonRpcProvider(process.env.RPC_URL ?? "http://127.0.0.1:8545");
const hash = process.env.TX;
if (hash === undefined) throw new Error("Set TX");

const receipt = await provider.waitForTransaction(hash);   // waits for inclusion
if (receipt === null) throw new Error("Transaction not found");
const mined = receipt.blockNumber;
const minedAt = (await provider.getBlock(mined))!.timestamp;
console.log(`included in block ${mined}, status ${receipt.status}`);

let stage = "included";
for (;;) {
  const [latest, safe, finalized] = await Promise.all(
    ["latest", "safe", "finalized"].map((tag) => provider.getBlock(tag)),
  );
  // If the block at our height changed, a reorg removed the transaction.
  const now = await provider.getBlock(mined);
  if (now?.hash !== receipt.blockHash) throw new Error("Reorged out: resend it");
  const next = finalized!.number >= mined ? "finalized"
    : safe!.number >= mined ? "safe" : "included";
  if (next !== stage || next === "finalized") {
    const mins = ((latest!.timestamp - minedAt) / 60).toFixed(1);
    console.log(`${next.padEnd(9)} after ${mins} min: latest ${latest!.number}, ` +
      `safe ${safe!.number}, finalized ${finalized!.number}, ` +
      `confirmations ${latest!.number - mined + 1}`);
    stage = next;
  }
  if (stage === "finalized") break;
  await new Promise((r) => setTimeout(r, 12_000));              // one slot
}
