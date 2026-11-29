from figlib import *
# The complete dApp architecture and one transaction's path (Section 4.1)
F = Fig(9.6, 5.9)
NUM = "#2E5C8A"
def node(x, y, w, h, color, title, sub):
    F.box(x, y, w, h, color=color); o = (x, y, x + w, y + h)
    F.text(x + w / 2, y + h - 22, title, size=9.2, weight="bold", owner=o)
    F.text(x + w / 2, y + 24, sub, size=7.8, owner=o)
def num(x, y, n, label, ha="left"):
    F.text(x, y, f"{n}", size=9, weight="bold", color=NUM, ha=ha)
    off = 12 if n < 10 else 19
    F.text(x + (off if ha == "left" else -off), y, label, size=7.6, color=GREY, ha=ha)

node(30, 460, 180, 80, "grey", "Frontend hosting", "web server or CDN,\nor IPFS / Arweave")
node(330, 460, 160, 80, "amber", "Wallet", "holds the key;\nshows and signs")
node(30, 280, 180, 90, "blue", "Frontend", "React app in the\nbrowser, ethers.js")
node(330, 280, 160, 90, "grey", "RPC provider", "node operator\nor your own node")
node(560, 280, 160, 90, "green", "Ethereum network", "mempool, builders,\nvalidators")
node(790, 280, 140, 90, "green", "Smart contract", "state and events")
node(30, 90, 180, 90, "amber", "Decentralized storage", "IPFS or Arweave:\nfiles found by hash")
node(330, 90, 160, 90, "grey", "Indexer", "events to a database,\nanswers queries")

F.arrow(80, 460, 80, 370); num(88, 415, 1, "load the app")
F.arrow(190, 370, 330, 485); num(268, 405, 2, "connect")
F.text(500, 500, "5 sign", size=9, weight="bold", color=NUM, ha="left")
F.arrow(410, 460, 410, 370); num(418, 415, 6, "signed tx")
F.arrow(210, 348, 330, 348); num(216, 360, 3, "read, simulate")
F.arrow(330, 302, 210, 302); num(216, 290, 10, "receipt")
F.arrow(120, 280, 120, 180); num(128, 230, 4, "put or fetch files")
F.arrow(490, 325, 560, 325); num(496, 340, 7, "gossip")
F.arrow(720, 325, 790, 325); num(726, 340, 8, "execute")
F.arrow(840, 280, 490, 150); num(700, 192, 9, "events")
F.arrow(330, 160, 200, 280); num(248, 250, 11, "history")
F.crop(70, 560)
print(F.save("Figure_4_2.png"))
