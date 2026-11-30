// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Escrow} from "./Escrow.sol";

/// @title ReentrantSeller
/// @notice DELIBERATELY HOSTILE: a seller contract that tries to withdraw a
///         second time from inside the payment of the first withdrawal.
contract ReentrantSeller {
    Escrow public escrow;
    uint256 public attempts;

    function setEscrow(Escrow e) external {
        escrow = e;
    }

    function cashOut() external {
        escrow.withdraw();
    }

    receive() external payable {
        attempts++;
        escrow.withdraw();                          // second withdrawal, re-entrant
    }
}
