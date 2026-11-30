// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title DemoToken
/// @notice A plain ERC-20 for the sweeper demonstration in Section 2.1.4.
contract DemoToken is ERC20 {
    constructor(address holder, uint256 amount) ERC20("Demo Token", "DEMO") {
        _mint(holder, amount);
    }
}
