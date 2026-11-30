import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();
const ONE = ethers.parseEther("1");
const eth = (x: bigint) => ethers.formatEther(x);

async function deployBox() {
  const [owner, alice, bob, mallory] = await ethers.getSigners();
  const v1 = await ethers.deployContract("DepositBoxV1");
  const init = v1.interface.encodeFunctionData("initialize", [owner.address]);
  const proxy = await ethers.deployContract("HubProxy", [await v1.getAddress(), init]);
  const at = await proxy.getAddress();
  const box = await ethers.getContractAt("DepositBoxV1", at);
  await box.connect(alice).deposit({ value: ONE * 5n });
  await box.connect(bob).deposit({ value: ONE * 3n });
  return { box, at, owner, alice, bob, mallory };
}

describe("Upgrade risks", function () {
  it("a reordered layout reads old values from the wrong slots", async function () {
    const { box, at, owner, alice } = await deployBox();
    console.log(`      V1: alice ${eth(await box.balanceOf(alice.address))} ETH, ` +
      `total ${eth(await box.totalDeposits())} ETH`);
    const bad = await ethers.deployContract("DepositBoxV2Reordered");
    await box.connect(owner).upgradeToAndCall(await bad.getAddress(), "0x");
    const v2 = await ethers.getContractAt("DepositBoxV2Reordered", at);
    console.log(`      V2 reordered: alice ${eth(await v2.balanceOf(alice.address))} ETH, ` +
      `total ${eth(await v2.totalDeposits())} ETH`);
    const slot0 = await ethers.provider.getStorage(at, 0);
    console.log(`      raw slot 0 still holds ${eth(BigInt(slot0))} ETH; ` +
      `proxy holds ${eth(await ethers.provider.getBalance(at))} ETH`);
    await expect(v2.connect(alice).withdraw(ONE))
      .to.be.revertedWithCustomError(v2, "Insufficient").withArgs(ONE, 0n);
    console.log("      alice's withdrawal of 1 ETH: reverted with Insufficient(1 ETH, 0)");
    expect(await v2.version()).to.equal("2-reordered");
    await v2.connect(alice).deposit({ value: ONE });              // new money lands in new slots
    await v2.connect(alice).withdraw(ONE);
    console.log(`      a new 1 ETH deposit goes in and out; the old ` +
      `${eth(await ethers.provider.getBalance(at))} ETH stay stranded`);
  });

  it("an appended layout keeps every value", async function () {
    const { box, at, owner, alice } = await deployBox();
    const good = await ethers.deployContract("DepositBoxV2Appended");
    await box.connect(owner).upgradeToAndCall(await good.getAddress(), "0x");
    const v2 = await ethers.getContractAt("DepositBoxV2Appended", at);
    expect(await v2.balanceOf(alice.address)).to.equal(ONE * 5n);
    expect(await v2.totalDeposits()).to.equal(ONE * 8n);
    expect(await v2.version()).to.equal("2-appended");
    await v2.connect(alice).withdraw(ONE * 5n);
    console.log(`      V2 appended: alice withdrew her 5 ETH; total now ` +
      `${eth(await v2.totalDeposits())} ETH`);
    await expect(v2.connect(alice).withdraw(1n))
      .to.be.revertedWithCustomError(v2, "Insufficient");
    const rejecter = await ethers.deployContract("RejectingCaller");
    await rejecter.forward(at, v2.interface.encodeFunctionData("deposit"), { value: ONE });
    await expect(rejecter.forward(at, v2.interface.encodeFunctionData("withdraw", [ONE])))
      .to.be.revertedWithCustomError(v2, "TransferFailed");
  });

  it("an unguarded upgrade hands the proxy to anyone", async function () {
    const { box, at, owner, mallory } = await deployBox();
    const careless = await ethers.deployContract("DepositBoxV2Unguarded");
    await box.connect(owner).upgradeToAndCall(await careless.getAddress(), "0x");
    const drainer = await ethers.deployContract("Drainer", [], mallory);
    const v2 = await ethers.getContractAt("DepositBoxV2Unguarded", at);
    await v2.connect(mallory).upgradeToAndCall(await drainer.getAddress(), "0x");
    const before = await ethers.provider.getBalance(mallory.address);
    const asDrainer = await ethers.getContractAt("Drainer", at);
    const r = await (await asDrainer.connect(mallory).drain(mallory.address)).wait();
    const gained = (await ethers.provider.getBalance(mallory.address)) - before + r!.fee;
    console.log(`      mallory upgraded the proxy and took ${eth(gained)} ETH`);
    expect(await ethers.provider.getBalance(at)).to.equal(0n);
  });
});
