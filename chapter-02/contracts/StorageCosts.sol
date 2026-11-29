// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title StorageCosts
/// @notice Used in Listing 2.5: one function per storage case, so that each
///         transaction's gas can be compared with a baseline call that takes
///         the same calldata and touches no storage.
/// @dev Teaching code. Compile without the optimizer (the default profile), so
///      every SLOAD and SSTORE written here stays in the bytecode.
contract StorageCosts {
    /// @notice Slot 0, empty until create() writes it.
    uint256 public fresh;
    /// @notice Slot 1, non-zero from deployment.
    uint256 public existing = 1;

    /// @notice A read returned zero, which the read cases treat as impossible.
    error Unexpected();

    /// @notice Baseline: same selector size and calldata, no storage access.
    function noop(uint256) external {}

    /// @notice Zero to non-zero: creates a storage slot.
    function create(uint256 v) external {
        fresh = v;
    }

    /// @notice Non-zero to non-zero: updates a slot that already exists.
    function update(uint256 v) external {
        existing = v;
    }

    /// @notice Two writes to one slot: the second finds the slot warm and dirty.
    function updateTwice(uint256 v) external {
        existing = v;
        existing = v + 1;
    }

    /// @notice One read of a slot (cold).
    function readOnce(uint256) external {
        if (existing == 0) revert Unexpected();
    }

    /// @notice Two reads of the same slot: one cold, one warm.
    function readTwice(uint256) external {
        uint256 x = existing;
        uint256 y = existing;
        if (x + y == 0) revert Unexpected();
    }

    /// @notice Non-zero to zero: clears a slot and earns a refund.
    function clear(uint256) external {
        existing = 0;
    }
}
