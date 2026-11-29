// Listing 3.17: compare the storage layouts of two implementations.
// Usage: npx hardhat compile && npx tsx scripts/storage-layout.ts
import { readFileSync, readdirSync } from "node:fs";

const SOURCE = "project/contracts/patterns/DepositBox.sol";
const dir = "artifacts/build-info";
type Slot = { label: string; slot: string; type: string };
const layouts = new Map<string, Slot[]>();
// Short type names: t_uint256 -> uint256, t_mapping(t_address,t_uint256) -> mapping.
const short = (t: string) => t.startsWith("t_mapping") ? "mapping" : t.replace("t_", "");
for (const f of readdirSync(dir).filter((n) => n.endsWith(".output.json"))) {
  const out = JSON.parse(readFileSync(`${dir}/${f}`, "utf8")).output;
  for (const [name, c] of Object.entries(out.contracts?.[SOURCE] ?? {})) {
    layouts.set(name, (c as { storageLayout: { storage: Slot[] } }).storageLayout.storage);
  }
}

function compare(oldName: string, newName: string) {
  const a = layouts.get(oldName)!, b = layouts.get(newName)!;
  console.log(`${oldName} -> ${newName}`);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const was = a[i] ? `${a[i].label} (${short(a[i].type)})` : "-";
    const now = b[i] ? `${b[i].label} (${short(b[i].type)})` : "-";
    const ok = !a[i] || (b[i] && a[i].label === b[i].label && a[i].type === b[i].type);
    console.log(`  slot ${b[i]?.slot ?? a[i].slot}  ${was.padEnd(26)} ${now.padEnd(26)} ${ok ? "ok" : "CONFLICT"}`);
  }
}
compare("DepositBoxV1", "DepositBoxV2Appended");
compare("DepositBoxV1", "DepositBoxV2Reordered");
