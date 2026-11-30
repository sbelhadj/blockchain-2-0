# Chapter 3 captured outputs

Captured 3 October 2026 and again on 11 October 2026 with Hardhat 3.18.1 (EDR, hardfork osaka), solc 0.8.34,
OpenZeppelin 5.6.1 and Slither 0.11.6.
- test-run.txt: npx hardhat test (79 passing: 44 Solidity, 35 Mocha)
- coverage.txt: scripts/coverage-summary.sh
- gas-compare.txt: npx hardhat run scripts/gas-compare.ts
- slither-summary.txt: scripts/slither-summary.sh

Second technical review, 29 November 2026: test-run and coverage recaptured with the 88-test suite; storage-layout (Listing 3.17), slither-escrow (Listing 3.26, scripts/slither-escrow.sh) and halmos (Listing 3.27: halmos --forge-build-out out-forge --contract VaultSpec) added.
