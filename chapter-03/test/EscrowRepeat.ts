import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();
const PRICE = ethers.parseEther("1");
const WINDOW = 7n * 24n * 3600n;

describe("Escrow: repeated withdrawal attempts", function () {
  it("pays once, then refuses with NothingOwed", async function () {
    const [buyer, seller, agent] = await ethers.getSigners();
    const escrow = await ethers.deployContract("Escrow", [
      buyer.address, seller.address, agent.address, PRICE, WINDOW]);
    await escrow.pay({ value: PRICE });
    await escrow.connect(agent).confirmDelivery();
    await expect(escrow.connect(seller).withdraw())
      .to.changeEtherBalances(ethers, [escrow, seller], [-PRICE, PRICE]);
    await expect(escrow.connect(seller).withdraw())
      .to.be.revertedWithCustomError(escrow, "NothingOwed").withArgs(seller.address);
    console.log("      second withdraw: reverted with NothingOwed(seller)");
  });

  it("blocks a seller contract that re-enters withdraw", async function () {
    const [buyer, , agent] = await ethers.getSigners();
    const seller = await ethers.deployContract("ReentrantSeller");
    const escrow = await ethers.deployContract("Escrow", [
      buyer.address, await seller.getAddress(), agent.address, PRICE, WINDOW]);
    await seller.setEscrow(await escrow.getAddress());
    await escrow.pay({ value: PRICE });
    await escrow.connect(agent).confirmDelivery();
    await expect(seller.cashOut()).to.be.revertedWithCustomError(escrow, "PaymentFailed");
    const owed = await escrow.owed(await seller.getAddress());
    const held = await ethers.provider.getBalance(await escrow.getAddress());
    console.log("      re-entrant cash-out: reverted with PaymentFailed");
    console.log(`      still owed ${ethers.formatEther(owed)} ETH; ` +
      `escrow holds ${ethers.formatEther(held)} ETH`);
    expect(owed).to.equal(held);
  });
});
