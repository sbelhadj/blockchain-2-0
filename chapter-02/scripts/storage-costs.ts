// Listing 2.6: what each storage case costs, measured from receipts.
// Usage: npx hardhat run scripts/storage-costs.ts
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

// Each case runs on a fresh contract, so every first access is cold.
async function gasOf(fn: string): Promise<bigint> {
  const c = await ethers.deployContract("StorageCosts");
  const tx = await c.getFunction(fn)(7n);
  const receipt = await tx.wait();
  return receipt!.gasUsed;
}

const base = await gasOf("noop");
// Prediction from Table 2.4 for the storage operations alone.
const cases: [string, string, number][] = [
  ["create", "zero to non-zero, cold", 22_100],
  ["update", "non-zero to non-zero, cold", 5_000],
  ["updateTwice", "same slot written twice", 5_100],
  ["readOnce", "one cold read", 2_100],
  ["readTwice", "cold read, then warm read", 2_200],
  ["clear", "non-zero to zero, refund", 5_000 - 4_800],
];
console.log(`baseline noop()              gasUsed ${base}`);
console.log("case          what it does                 gasUsed   extra  Table 2.4");
for (const [fn, what, predicted] of cases) {
  const used = await gasOf(fn);
  const extra = used - base;
  console.log(
    `${fn.padEnd(13)} ${what.padEnd(28)} ${used.toString().padStart(7)}` +
      `${extra.toString().padStart(8)}  ${predicted.toString().padStart(9)}`,
  );
}
