from figlib import *
# Bisection over the toy trace of Listing bisection.py (Section 6.3.5)
F = Fig(9.6, 4.8)
N = 1_048_576
X0, X1 = 150, 760
sx = lambda v: X0 + (X1 - X0) * v / N
rows = [("start", 0, N, None), ("round 1", 524_288, N, "agree at 524,288"),
        ("round 2", 524_288, 786_432, "disagree at 786,432"),
        ("round 3", 655_360, 786_432, "agree at 655,360")]
Y, H, GAP = 400, 26, 50
for i, (label, lo, hi, note) in enumerate(rows):
    y = Y - i * GAP
    F.text(X0 - 12, y + H / 2, label, size=8.6, weight="bold", ha="right")
    if lo > 0:
        F.box(X0, y, sx(lo) - X0, H, color="green", round_=2)
    F.box(sx(lo), y, sx(hi) - sx(lo), H, color="red", round_=2)
    if hi < N:
        F.box(sx(hi), y, X1 - sx(hi), H, color="grey", round_=2)
    if note:
        F.text(X1 + 8, y + H / 2, note, size=7.8, color=GREY, ha="left")
F.text(X0, Y + H + 16, "step 0", size=7.8, color=GREY, ha="left")
F.text(X1, Y + H + 16, "step 1,048,576", size=7.8, color=GREY, ha="right")
F.text((X0 + X1) / 2, 222, "... 16 more rounds, each halving the red range ...",
       size=8.4, color=GREY, style="italic")
# final: one step
yb = 80
F.box(150, yb, 330, 72, color="red"); o = (150, yb, 480, yb + 72)
F.text(315, yb + 50, "round 20: one disputed step", size=9, weight="bold", owner=o)
F.text(315, yb + 22, "agreed at 700,000, disputed at 700,001", size=8.2, owner=o)
F.arrow(480, yb + 36, 540, yb + 36)
F.box(540, yb, 360, 72, color="blue"); o2 = (540, yb, 900, yb + 72)
F.text(720, yb + 50, "L1 contract executes that step", size=9, weight="bold", owner=o2)
F.text(720, yb + 22, "result differs from the claim: bond lost", size=8.2, owner=o2)
F.box(150, 180, 22, 14, color="green", round_=2); F.text(178, 187, "both agree", size=7.8, ha="left")
F.box(270, 180, 22, 14, color="red", round_=2); F.text(298, 187, "still disputed", size=7.8, ha="left")
F.box(410, 180, 22, 14, color="grey", round_=2); F.text(438, 187, "already disagree, ignored", size=7.8, ha="left")
F.crop(66, 450)
print(F.save("Figure_6_4.png"))
