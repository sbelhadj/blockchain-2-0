# Chapter 6 captured outputs

Captured 4 October 2026 (compare-local and localOp.json again on 11 October 2026) with Hardhat 3.18.1 and Python 3.12.3.
- compare-local.txt: scripts/compare.ts on results from the localL1 and localOp
  simulated networks (Hardhat 3 edr-simulated, chainType l1 and op).
- localOp.json: raw result of scripts/deploy-and-measure.ts on localOp.
- pos-rewards.txt: python3 tools/pos_rewards.py (example input: 34,000,000 ETH staked).
[VERIFY] Sepolia and Base Sepolia (or OP Sepolia) results to be captured with real
keys and added here as sepolia.json and baseSepolia.json (or opSepolia.json).

Second technical review, 29 November 2026: bisection (Listing 6.2, python3 tools/bisection.py) added.
