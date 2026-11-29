import { expect } from "chai";
import { network } from "hardhat";
import { Wallet, getBytes, type BytesLike } from "ethers";

const { ethers, networkHelpers } = await network.create();
const E18 = 10n ** 18n;
const fmt = (x: bigint) => Number(ethers.formatEther(x)).toLocaleString("en-US");
// Three validators with fixed keys, sorted by address as the minter requires.
const validators = [1, 2, 3].map((i) => new Wallet(ethers.toBeHex(0xb0 + i, 32)))
  .sort((a, b) => (BigInt(a.address) < BigInt(b.address) ? -1 : 1));
const CAP = 100_000n * E18;

async function sign(minter: { digest: (...a: unknown[]) => Promise<string> },
  signers: Wallet[], id: bigint, to: string, amount: bigint): Promise<BytesLike[]> {
  const raw = await minter.digest(id, to, amount);                // already EIP-191 prefixed
  return signers.map((w) => w.signingKey.sign(getBytes(raw)).serialized);
}

async function deploy(name: "BridgeMinter" | "BridgeMinterBuggy") {
  const minter = await ethers.deployContract(name, [validators.map((v) => v.address), 2n, CAP]);
  const wrapped = await ethers.getContractAt("WrappedToken", await minter.wrapped());
  return { minter, wrapped };
}

describe("Lock-and-mint bridge", function () {
  it("mints once for a real deposit signed by 2 of 3 validators", async function () {
    const [, alice] = await ethers.getSigners();
    const token = await ethers.deployContract("WrappedToken", [alice.address]);
    await token.connect(alice).mint(alice.address, 1_000n * E18);  // stands in for the original token
    const vault = await ethers.deployContract("BridgeVault", [await token.getAddress()]);
    await token.connect(alice).approve(await vault.getAddress(), 1_000n * E18);
    await vault.connect(alice).lock(1_000n * E18, alice.address);   // deposit id 0
    const { minter, wrapped } = await deploy("BridgeMinter");
    const sigs = await sign(minter, validators.slice(0, 2), 0n, alice.address, 1_000n * E18);
    await minter.mint(0n, alice.address, 1_000n * E18, sigs);
    console.log(`      locked 1,000; minted ${fmt(await wrapped.balanceOf(alice.address))} wTKN`);
    await expect(minter.mint(0n, alice.address, 1_000n * E18, sigs))
      .to.be.revertedWithCustomError(minter, "AlreadyProcessed");
    console.log("      the same message again: reverted with AlreadyProcessed");
  });

  it("stolen keys mint without a deposit, up to the daily cap", async function () {
    const [, , mallory] = await ethers.getSigners();
    const { minter, wrapped } = await deploy("BridgeMinter");
    const stolen = validators.slice(1, 3);                           // two of three keys
    await minter.mint(900n, mallory.address, CAP,
      await sign(minter, stolen, 900n, mallory.address, CAP));
    console.log(`      2 stolen keys, no deposit: minted ${fmt(await wrapped.balanceOf(mallory.address))} wTKN`);
    await expect(minter.mint(901n, mallory.address, CAP,
      await sign(minter, stolen, 901n, mallory.address, CAP)))
      .to.be.revertedWithCustomError(minter, "CapExceeded");
    console.log("      second forged mint the same day: reverted with CapExceeded");
  });

  it("a duplicate-signature bug lets one key act as two", async function () {
    const [, , mallory] = await ethers.getSigners();
    const one = [validators[0], validators[0]];                      // one key, signed twice
    const buggy = await deploy("BridgeMinterBuggy");
    await buggy.minter.mint(7n, mallory.address, 50_000n * E18,
      await sign(buggy.minter, one, 7n, mallory.address, 50_000n * E18));
    console.log(`      buggy minter, 1 key twice: minted ${fmt(await buggy.wrapped.balanceOf(mallory.address))} wTKN`);
    const fixed = await deploy("BridgeMinter");
    await expect(fixed.minter.mint(7n, mallory.address, 50_000n * E18,
      await sign(fixed.minter, one, 7n, mallory.address, 50_000n * E18)))
      .to.be.revertedWithCustomError(fixed.minter, "NotEnoughSignatures").withArgs(1n, 2n);
    console.log("      fixed minter, same signatures: NotEnoughSignatures(1, 2)");
  });

  it("a zero trusted root accepts messages nobody proved", async function () {
    const [, , mallory, copycat] = await ethers.getSigners();
    const inbox = await ethers.deployContract("RootInbox", [ethers.ZeroHash]);
    const wrapped = await ethers.getContractAt("WrappedToken", await inbox.wrapped());
    await networkHelpers.mine();
    await inbox.process(mallory.address, 100_000n * E18, 1n);       // never proven
    await inbox.process(copycat.address, 100_000n * E18, 1n);       // same call, new recipient
    console.log(`      mallory ${fmt(await wrapped.balanceOf(mallory.address))} wTKN, ` +
      `copycat ${fmt(await wrapped.balanceOf(copycat.address))} wTKN, no proof for either`);
    const safe = await ethers.deployContract("RootInbox", [ethers.id("a real root")]);
    await expect(safe.process(mallory.address, 100_000n * E18, 1n))
      .to.be.revertedWithCustomError(safe, "NotAcceptable");
    console.log("      inbox initialized with a real root: NotAcceptable(0x00...)");
  });
});
