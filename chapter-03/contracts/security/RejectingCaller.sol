// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title RejectingCaller
/// @notice Test helper: forwards any call it is given and refuses all ether it
///         receives, so tests can reach the TransferFailed branches.
contract RejectingCaller {
    function forward(address target, bytes calldata data) external payable {
        (bool ok, bytes memory ret) = target.call{value: msg.value}(data);
        if (!ok) {
            assembly {
                revert(add(ret, 32), mload(ret))
            }
        }
    }

    receive() external payable {
        revert();
    }
}
