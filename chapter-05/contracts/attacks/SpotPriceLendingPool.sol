// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SimpleAMM} from "../amm/SimpleAMM.sol";

/// @title SpotPriceLendingPool
/// @notice DELIBERATELY FLAWED: do not deploy. The lending rules of LendingPool,
///         but the WETH price is read from one AMM pool's current reserves, a
///         number anyone can move inside a single transaction.
contract SpotPriceLendingPool is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant LTV_BPS = 7_500;
    IERC20 public immutable collateral;                   // WETH, 18 decimals
    IERC20 public immutable stable;                       // tUSD, 6 decimals
    SimpleAMM public immutable amm;                       // tokenA = WETH, tokenB = tUSD

    mapping(address => uint256) public collateralOf;
    mapping(address => uint256) public debtOf;

    error ExceedsBorrowLimit(uint256 requested, uint256 available);

    constructor(IERC20 collateral_, IERC20 stable_, SimpleAMM amm_) {
        collateral = collateral_;
        stable = stable_;
        amm = amm_;
    }

    /// @notice USD per WETH with 18 decimals, straight from the reserves: the flaw.
    function price() public view returns (uint256) {
        return amm.reserveB() * 1e12 * 1e18 / amm.reserveA();
    }

    function availableToBorrow(address user) public view returns (uint256) {
        uint256 limitUsd = collateralOf[user] * price() / 1e18 * LTV_BPS / 10_000;
        uint256 limit = limitUsd / 1e12;                  // 18 to 6 decimals
        return limit > debtOf[user] ? limit - debtOf[user] : 0;
    }

    function supply(uint256 amount) external {
        stable.safeTransferFrom(msg.sender, address(this), amount);
    }

    function depositCollateral(uint256 amount) external nonReentrant {
        collateralOf[msg.sender] += amount;
        collateral.safeTransferFrom(msg.sender, address(this), amount);
    }

    function borrow(uint256 amount) external nonReentrant {
        uint256 available = availableToBorrow(msg.sender);
        if (amount > available) revert ExceedsBorrowLimit(amount, available);
        debtOf[msg.sender] += amount;
        stable.safeTransfer(msg.sender, amount);
    }
}
