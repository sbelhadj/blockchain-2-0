#!/usr/bin/env bash
# Run Slither on Escrow, first without informational findings, then with them.
# Requires: pip install slither-analyzer, and solc 0.8.34 on PATH.
set -uo pipefail
for level in "--exclude-informational" "--show-ignored-findings"; do
  found=$(slither contracts/basics/Escrow.sol \
    --solc-remaps "@openzeppelin/=node_modules/@openzeppelin/" \
    --exclude-dependencies $level 2>&1 \
    | sed -n "s/^Detector: //p" | sort -u | paste -sd, - | sed "s/,/, /g")
  label="all findings"; [ "$level" = "--exclude-informational" ] && label="low and above"
  printf '%-15s %s\n' "$label" "${found:-none}"
done
