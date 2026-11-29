import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();
const ONE = ethers.parseEther("1");
const TX_GAS_CAP = 16_777_216n;                     // EIP-7825, since Fusaka
// Coverage instrumentation lifts gas limits, so the cap check only runs without it.
const COVERAGE = process.argv.includes("--coverage");

describe("Denial of service", function () {
  it("a king that refuses refunds freezes the push version", async function () {
    const [, alice, mallory, bob] = await ethers.getSigners();
    const game = await ethers.deployContract("KingOfTheHill");
    await game.connect(alice).claim({ value: ONE });
    const blocker = await ethers.deployContract("KingBlocker", [], mallory);
    await blocker.attack(await game.getAddress(), { value: ONE * 2n });
    await expect(game.connect(bob).claim({ value: ONE }))
      .to.be.revertedWithCustomError(game, "BidTooLow");
    await expect(game.connect(bob).claim({ value: ONE * 10n }))
      .to.be.revertedWithCustomError(game, "RefundFailed");
    console.log(`      king after bob's 10 ETH bid: ${await game.king() === await blocker.getAddress() ? "still the blocker" : "bob"}`);
  });

  it("the pull version keeps working", async function () {
    const [, alice, mallory, bob] = await ethers.getSigners();
    const game = await ethers.deployContract("KingOfTheHillPull");
    await game.connect(alice).claim({ value: ONE });
    await game.connect(mallory).claim({ value: ONE * 2n });
    await game.connect(bob).claim({ value: ONE * 10n });
    expect(await game.king()).to.equal(bob.address);
    expect(await game.refunds(mallory.address)).to.equal(ONE * 2n);
    await expect(game.connect(alice).claim({ value: ONE }))
      .to.be.revertedWithCustomError(game, "BidTooLow");
    await expect(game.connect(mallory).withdraw())
      .to.changeEtherBalances(ethers, [game, mallory], [-ONE * 2n, ONE * 2n]);
    await expect(game.connect(mallory).withdraw())
      .to.be.revertedWithCustomError(game, "NothingToWithdraw");
    // A king that refuses ether only blocks its own refund.
    const rejecter = await ethers.deployContract("RejectingCaller");
    const claim = game.interface.encodeFunctionData("claim");
    await rejecter.forward(await game.getAddress(), claim, { value: ONE * 11n });
    await game.connect(alice).claim({ value: ONE * 12n });
    const pull = game.interface.encodeFunctionData("withdraw");
    await expect(rejecter.forward(await game.getAddress(), pull))
      .to.be.revertedWithCustomError(game, "TransferFailed");
  });

  it("an unbounded loop stops fitting in a transaction", async function () {
    const list = await ethers.deployContract("RewardList");
    const spammer = await ethers.deployContract("RewardSpammer");
    const at = await list.getAddress();
    let spamGas = 0n;
    const grow = async (to: number) => {
      const from = Number(await list.payeeCount());
      for (let i = from; i < to; i += 100) {
        const r = await (await spammer.spam(at, i, Math.min(100, to - i))).wait();
        spamGas += r!.gasUsed;
      }
    };
    const used: bigint[] = [];
    for (const n of [100, 200]) {
      await grow(n);
      used.push(await list.distribute.estimateGas());
      console.log(`      distribute() with ${n} payees: ${used.at(-1)} gas`);
    }
    const perPayee = (used[1] - used[0]) / 100n;
    const breaks = (TX_GAS_CAP - used[0]) / perPayee + 100n;
    console.log(`      about ${perPayee} gas per payee; the cap is passed near ${breaks} payees`);
    await grow(Number(breaks) + 10);
    console.log(`      attacker's gas to register ${await list.payeeCount()} payees: ${spamGas}`);
    const reason = async (opts: object) => {
      try { await list.distribute(opts); return "accepted"; }
      catch (e) { return (e as Error).message.split("\n")[0]; }
    };
    console.log(`      distribute() with ${await list.payeeCount()} payees: ${await reason({})}`);
    const capped = (await reason({ gasLimit: 30_000_000 })).replace(/^.* and exceeds/, "exceeds");
    console.log(`      with gasLimit 30,000,000: ${capped}`);
    if (!COVERAGE) expect(await reason({})).to.not.equal("accepted");
  });

  it("the paged version always fits", async function () {
    const list = await ethers.deployContract("RewardListPaged");
    for (let i = 0; i < 250; i++) await list.register(ethers.toBeHex(0x100000 + i, 20));
    await expect(list.distribute(201)).to.be.revertedWithCustomError(list, "PageTooLarge");
    const g = await list.distribute.estimateGas(200);
    expect(g).to.be.lessThan(TX_GAS_CAP);
    await list.distribute(200);
    await list.distribute(200);                       // finishes the last 50 and wraps
    expect(await list.cursor()).to.equal(0n);
    console.log(`      one page of 200 payees: ${g} gas`);
  });
});
