# Listing 2.8: when does a block become safe, and when final?
# Slot arithmetic for Gasper under normal conditions (two thirds of stake online).
# Usage: python3 tools/finality_timeline.py
SLOT_SECONDS = 12
SLOTS_PER_EPOCH = 32


def stages(offset):
    """Slots from inclusion until the block is justified (safe) and finalized.

    offset is the block's position in its epoch, 0 to 31. A checkpoint is
    justified at the end of its own epoch and finalized at the end of the next.
    A block in slot 0 is itself the checkpoint of epoch e; any later block is
    covered by the checkpoint of epoch e + 1.
    """
    if offset == 0:
        justified, finalized = SLOTS_PER_EPOCH, 2 * SLOTS_PER_EPOCH
    else:
        justified, finalized = 2 * SLOTS_PER_EPOCH, 3 * SLOTS_PER_EPOCH
    return justified - offset, finalized - offset


def minutes(slots):
    return slots * SLOT_SECONDS / 60


print("offset  safe after          final after")
for k in (0, 1, 16, 31):
    s, f = stages(k)
    print(f"{k:>6}  {s:>3} slots {minutes(s):>5.1f} min"
          f"  {f:>3} slots {minutes(f):>5.1f} min")
avg = sum(stages(k)[1] for k in range(SLOTS_PER_EPOCH)) / SLOTS_PER_EPOCH
print(f"average time to finality over all offsets: {minutes(avg):.1f} min")
