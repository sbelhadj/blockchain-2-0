// Listing 5.7: what a lending pool does with a wrong price, and with an old one.
// Usage: npx hardhat run scripts/wrong-price.ts
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();
const E18 = 10n ** 18n, E6 = 10n ** 6n;
const usd8 = (x: number) => BigInt(x) * 10n ** 8n;
const usd = (x: bigint) => Number(ethers.formatUnits(x, 6)).toLocaleString("en-US");
const hf = (x: bigint) => Number(ethers.formatUnits(x, 18)).toFixed(3);

const [owner, lender, bob, liquidator] = await ethers.getSigners();
const weth = await ethers.deployContract("TestToken", ["Wrapped ETH", "WETH", 18]);
const tusd = await ethers.deployContract("TestToken", ["Test USD", "tUSD", 6]);
const feed = await ethers.deployContract("MockPriceFeed", [usd8(2_500)]);
const pool = await ethers.deployContract("LendingPool",
  [await weth.getAddress(), await tusd.getAddress(), await feed.getAddress(),
    owner.address]);
const at = await pool.getAddress();
await tusd.mint(lender.address, 100_000n * E6);
await tusd.connect(lender).approve(at, 100_000n * E6);
await pool.connect(lender).supply(100_000n * E6);
await weth.mint(bob.address, E18);
await weth.connect(bob).approve(at, E18);
await pool.connect(bob).depositCollateral(E18);                 // 1 WETH, worth $2,500

const fair = await pool.availableToBorrow(bob.address);
console.log(`true price $2,500: Bob may borrow ${usd(fair)} tUSD`);
await feed.setPrice(usd8(5_000));                                // the feed is wrong by 2x
const limit = await pool.availableToBorrow(bob.address);
await pool.connect(bob).borrow(limit);
console.log(`feed reports $5,000: Bob borrows ${usd(limit)} tUSD`);
await feed.setPrice(usd8(2_500));                                // the feed is corrected
console.log(`feed corrected: health factor ${hf(await pool.healthFactor(bob.address))}`);

// A liquidator repays the most the 50% close factor allows and takes a 5% bonus.
await tusd.mint(liquidator.address, 10_000n * E6);
await tusd.connect(liquidator).approve(at, 10_000n * E6);
const repay = (await pool.debtOf(bob.address)) / 2n;
await pool.connect(liquidator).liquidate(bob.address, repay);
const seized = await weth.balanceOf(liquidator.address);
console.log(`liquidation: repays ${usd(repay)} tUSD, ` +
  `receives ${ethers.formatEther(seized)} WETH ` +
  `(worth ${usd(seized * 2_500n / 10n ** 12n)})`);
const debt = await pool.debtOf(bob.address);
const left = await pool.collateralOf(bob.address);
const leftUsd = left * 2_500n / 10n ** 12n;                       // 18 to 6 decimals
console.log(`Bob is left with ${usd(debt)} tUSD debt ` +
  `against ${ethers.formatEther(left)} WETH ` +
  `(worth ${usd(leftUsd)})`);
console.log(`shortfall the lenders carry: ${usd(debt - leftUsd)} tUSD`);

// Carol meets the other failure: a feed that stops updating.
const carol = liquidator;
await weth.mint(carol.address, E18);
await weth.connect(carol).approve(at, E18);
await pool.connect(carol).depositCollateral(E18);
await networkHelpers.time.increase(2 * 3600);
try {
  await pool.connect(carol).borrow(1_000n * E6);
} catch (e) {
  const name = pool.interface.parseError((e as { data: string }).data)?.name;
  console.log(`feed silent for two hours: Carol's borrow reverts with ${name}`);
}
