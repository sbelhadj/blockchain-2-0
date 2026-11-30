// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Callback a flash borrower implements, in the style of ERC-3156.
interface IFlashBorrower {
    function onFlashLoan(address initiator, uint256 amount, uint256 fee, bytes calldata data)
        external
        returns (bytes32);
}

/// @title FlashLender
/// @notice Lends its whole balance to anyone for the length of one call, for a
///         0.09% fee. If the loan and fee are not back by the end of the call,
///         the transaction reverts and the loan never happened.
contract FlashLender is ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant CALLBACK_SUCCESS = keccak256("ERC3156FlashBorrower.onFlashLoan");
    uint256 public constant FEE_BPS = 9;
    IERC20 public immutable token;

    error BadCallback();
    error NotRepaid(uint256 balance, uint256 required);

    constructor(IERC20 token_) {
        token = token_;
    }

    function flashLoan(IFlashBorrower receiver, uint256 amount, bytes calldata data)
        external
        nonReentrant
    {
        uint256 before = token.balanceOf(address(this));
        uint256 fee = amount * FEE_BPS / 10_000;
        token.safeTransfer(address(receiver), amount);
        if (receiver.onFlashLoan(msg.sender, amount, fee, data) != CALLBACK_SUCCESS) {
            revert BadCallback();
        }
        token.safeTransferFrom(address(receiver), address(this), amount + fee);
        uint256 after_ = token.balanceOf(address(this));
        if (after_ < before + fee) revert NotRepaid(after_, before + fee);
    }
}
