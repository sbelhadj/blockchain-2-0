from figlib import *
# One ETH transfer, from signature to finality (Section 2.5.4)
F = Fig(9.6, 4.6)
stages = [("Signed", "in the wallet", "grey"), ("Pending", "in mempools", "amber"),
          ("Included", "in the head block", "blue"), ("Safe", "justified checkpoint", "blue"),
          ("Finalized", "finalized checkpoint", "green")]
when = ["0 s", "about 1 s", "next slot, 12 s or less", "inclusion + 6.4 to 12.6 min", "inclusion + 12.8 to 19 min"]
undo = ["yes: it has not\nleft the wallet", "replace with a\nhigher fee, or dropped", "a reorg of recent\nblocks can drop it",
        "only a long split or\nmisbehaving validators", "only by burning a\nthird of all stake"]
tag = ["", "no block number yet", "tag: latest", "tag: safe", "tag: finalized"]
BW, BH, Y = 150, 78, 250
for i, ((t, s, c), w, u, g) in enumerate(zip(stages, when, undo, tag)):
    x = 18 + i * (BW + 37)
    F.box(x, Y, BW, BH, color=c); own = (x, Y, x + BW, Y + BH)
    F.text(x + BW / 2, Y + BH - 22, t, size=10, weight="bold", owner=own)
    F.text(x + BW / 2, Y + 24, s, size=8.4, owner=own)
    if i: F.arrow(x - 37, Y + BH / 2, x, Y + BH / 2)
    F.text(x + BW / 2, Y + BH + 22, w, size=8.4, weight="bold", color=INK)
    F.box(x + 8, 140, BW - 16, 62, color="white"); own2 = (x + 8, 140, x + BW - 8, 202)
    F.text(x + BW / 2, 171, u, size=7.8, color=INK, owner=own2)
    if g: F.text(x + BW / 2, 118, g, size=8, color=GREY, style="italic")
F.text(18, 222, "Can it still be undone?", size=8.6, weight="bold", color=GREY, ha="left")
F.text(18 + 5 * (BW + 37) - 37, Y + BH + 22, "", size=8)
F.crop(100, 372)
print(F.save("Figure_2_7.png"))
