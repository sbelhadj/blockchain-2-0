# Listing 6.2: how a fraud proof narrows a dispute to one step.
# A toy machine: state[i + 1] = sha256(state[i] || i). The proposer's trace is
# wrong from one step on; the challenger has the honest trace. Each round, the
# proposer reveals the state at the midpoint of the disputed range, and the
# challenger keeps the half where the two of them stop agreeing.
# Usage: python3 tools/bisection.py
from hashlib import sha256

N = 2 ** 20                       # steps in the disputed execution
BAD = 700_001                     # first step whose claimed result is wrong


def step(state, i):
    return sha256(state + i.to_bytes(8, "big")).digest()


honest = [b"\x00" * 32]
for i in range(N):
    honest.append(step(honest[-1], i))
claimed = honest[:BAD] + [sha256(b"wrong" + s).digest() for s in honest[BAD:]]

print(f"trace length       {N:,} steps")
print(f"proposer's claim   correct up to step {BAD - 1:,}, wrong after it")
lo, hi, rounds, log = 0, N, 0, []   # both agree on state[lo], disagree on state[hi]
while hi - lo > 1:
    mid = (lo + hi) // 2
    rounds += 1
    agree = claimed[mid] == honest[mid]
    verdict = "agree" if agree else "disagree"
    log.append(f"round {rounds:>2}: state at step {mid:>9,}  {verdict}")
    lo, hi = (mid, hi) if agree else (lo, mid)
for line in log[:3] + ["..."] + log[-3:]:
    print(line)
print(f"after {rounds} rounds the dispute is one step: {lo:,} -> {hi:,}")
onchain = step(honest[lo], lo)    # the L1 contract runs this single step itself
print(f"L1 executes step {lo:,} from the agreed state")
print(f"  proposer claimed  0x{claimed[hi].hex()[:16]}...")
print(f"  L1 computed       0x{onchain.hex()[:16]}...")
won = onchain == claimed[hi]
print(f"verdict: {'proposer wins' if won else 'proposer loses its bond'}")
