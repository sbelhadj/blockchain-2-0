import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();
const E18 = 10n ** 18n, E6 = 10n ** 6n;
const usd = (x: bigint, d = 6) => Number(ethers.formatUnits(x, d)).toLocaleString("en-US",
  { maximumFractionDigits: 0 });
const FAIR = 3_000n;                                       // USD per WETH before the attack
const LOAN = 900_000n * E6;
const OWN_WETH = 10n * E18;

async function setUp(kind: "spot" | "feed") {
  const [owner, lp, lender, mallory] = await ethers.getSigners();
  const weth = await ethers.deployContract("TestToken", ["Wrapped ETH", "WETH", 18]);
  const tusd = await ethers.deployContract("TestToken", ["Test USD", "tUSD", 6]);
  const amm = await ethers.deployContract("SimpleAMM",
    [await weth.getAddress(), await tusd.getAddress(), owner.address]);
  // The AMM pool of Exercise 5.2: 100 WETH and 300,000 tUSD, a price of $3,000.
  await weth.mint(lp.address, 100n * E18);
  await tusd.mint(lp.address, 300_000n * E6);
  await weth.connect(lp).approve(await amm.getAddress(), 100n * E18);
  await tusd.connect(lp).approve(await amm.getAddress(), 300_000n * E6);
  await amm.connect(lp).addLiquidity(100n * E18, 300_000n * E6, 0n, 2n ** 40n);
  let pool;
  if (kind === "spot") {
    pool = await ethers.deployContract("SpotPriceLendingPool",
      [await weth.getAddress(), await tusd.getAddress(), await amm.getAddress()]);
  } else {
    const feed = await ethers.deployContract("MockPriceFeed", [FAIR * 10n ** 8n]);
    pool = await ethers.deployContract("LendingPool", [await weth.getAddress(),
      await tusd.getAddress(), await feed.getAddress(), owner.address]);
  }
  await tusd.mint(lender.address, 500_000n * E6);          // lenders' money in the pool
  await tusd.connect(lender).approve(await pool.getAddress(), 500_000n * E6);
  await pool.connect(lender).supply(500_000n * E6);
  const flash = await ethers.deployContract("FlashLender", [await tusd.getAddress()]);
  await tusd.mint(await flash.getAddress(), 1_000_000n * E6);
  const attacker = await ethers.deployContract("PriceAttacker", [await flash.getAddress(),
    await amm.getAddress(), await pool.getAddress(), await weth.getAddress(),
    await tusd.getAddress()], mallory);
  await weth.mint(await attacker.getAddress(), OWN_WETH);  // Mallory's own 10 WETH
  return { pool, tusd, attacker, mallory };
}

async function run(kind: "spot" | "feed") {
  const { pool, tusd, attacker, mallory } = await setUp(kind);
  await attacker.connect(mallory).attack(LOAN);
  const gained = await tusd.balanceOf(mallory.address);
  const left = OWN_WETH * FAIR / 10n ** 12n;                // collateral left behind, in tUSD units
  const debt = await pool.debtOf(await attacker.getAddress());
  console.log(`      AMM price mid-attack $${usd(await attacker.spotDuring(), 18)}, ` +
    `price the pool used $${usd(await attacker.poolPriceDuring(), 18)}`);
  console.log(`      borrowed ${usd(debt)} tUSD against 10 WETH worth $${usd(left)}`);
  console.log(`      Mallory keeps ${usd(gained)} tUSD; net of the 10 WETH she leaves: ` +
    `${gained > left ? "+" : "-"}$${usd(gained > left ? gained - left : left - gained)}`);
  console.log(`      unbacked debt left in the pool: $${usd(debt > left ? debt - left : 0n)}`);
  return { gained, left };
}

describe("Flash-loan price manipulation", function () {
  it("drains a pool that prices collateral from AMM reserves", async function () {
    const { gained, left } = await run("spot");
    expect(gained).to.be.greaterThan(left);
  });

  it("gains nothing against the same pool priced by a feed", async function () {
    const { gained, left } = await run("feed");
    expect(gained).to.be.lessThan(left);
  });
});
