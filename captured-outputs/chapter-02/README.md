# Chapter 2 captured outputs

All captured 3 October 2026, and again on 11 October 2026 with scripts/capture-all.sh, on a local Hardhat 3.18.1 node (EDR, hardfork osaka),
in this order on one chain: listing-2-13 (delegate-demo), listing-2-12 (read-storage),
set-delegation, listing-2-11 (account-info), listing-2-14 (account-type),
listing-2-7 (fee-from-receipt on the batch tx from listing-2-13).
listing-2-4 comes from solc 0.8.34 (disassemble.sh).
Sepolia runs are done by the reader in Exercises 2.1 to 2.4.

Added 29 November 2026, after the second technical review, on a fresh in-process Hardhat network (EDR, hardfork osaka) for each script:
sweeper-demo (Listing 2.2), storage-costs (Listing 2.6),
finality-timeline (Listing 2.8, python3 tools/finality_timeline.py), trie-proofs (Listing 2.3, python3 tools/trie_proofs.py).
Listings 2.9 (finality-watch) and 2.10 (historical-state) need Sepolia and archive endpoints; their captures are taken at freeze. [VERIFY]
