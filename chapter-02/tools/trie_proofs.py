# Listing 2.3: how long is a Merkle branch for one key?
# Formula from EIP-7864: 32 * (k - 1) * log(N) / log(k) bytes for arity k and N keys,
# counting only the sibling hashes (no encoding overhead, no leaf data).
# Usage: python3 tools/trie_proofs.py
from math import log

print("keys in the tree   hexary (k=16)   binary (k=2)   ratio")
for exp in (28, 30, 32):
    n = 2 ** exp
    hexary = 32 * 15 * log(n) / log(16)
    binary = 32 * 1 * log(n) / log(2)
    print(f"2^{exp} = {n:>13,}  {hexary:>7,.0f} bytes  {binary:>7,.0f} bytes"
          f"   {hexary / binary:.2f}")
