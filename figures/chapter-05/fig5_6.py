from figlib import *
# The flash-loan attack of Section 5.7.3, as measured in the test output
F = Fig(9.6, 4.4)
steps = [("1 Borrow", "900,000 tUSD from\nFlashLender"),
         ("2 Buy WETH", "AMM price rises\n\\$3,000 to \\$47,892"),
         ("3 Borrow", "10 WETH collateral\nyields 359,190 tUSD"),
         ("4 Sell WETH", "AMM price returns\nto about \\$3,000"),
         ("5 Repay", "900,000 tUSD plus\n810 tUSD fee")]
cols = ["amber", "blue", "red", "blue", "amber"]
BW, BH, Y = 152, 92, 220
x0 = 30
F.box(16, Y - 26, 5 * BW + 4 * 30 + 28, BH + 70, color="white")
F.text(16 + (5 * BW + 4 * 30 + 28) / 2, Y + BH + 28, "one transaction: if any step fails, every step is undone",
       size=8.6, color=GREY, style="italic")
for i, ((t, s), c) in enumerate(zip(steps, cols)):
    x = x0 + i * (BW + 30)
    F.box(x, Y, BW, BH, color=c); own = (x, Y, x + BW, Y + BH)
    F.text(x + BW / 2, Y + BH - 22, t, size=9.6, weight="bold", owner=own)
    F.text(x + BW / 2, Y + 30, s, size=8.2, owner=own)
    if i: F.arrow(x - 30, Y + BH / 2, x, Y + BH / 2)
F.box(30, 92, 410, 64, color="green"); o1 = (30, 92, 440, 156)
F.text(235, 136, "Mallory keeps 357,026 tUSD", size=9, weight="bold", owner=o1)
F.text(235, 110, "and leaves 10 WETH (\\$30,000) behind", size=8.2, owner=o1)
F.box(478, 92, 420, 64, color="red"); o2 = (478, 92, 898, 156)
F.text(688, 136, "Pool left with \\$329,190 of debt", size=9, weight="bold", owner=o2)
F.text(688, 110, "that no collateral covers", size=8.2, owner=o2)
F.crop(80, 380)
print(F.save("Figure_5_6.png"))
