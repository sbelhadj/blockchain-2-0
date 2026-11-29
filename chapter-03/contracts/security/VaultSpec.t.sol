// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {SecureVault} from "./SecureVault.sol";
import {VulnerableVault} from "./VulnerableVault.sol";
import {Attacker} from "./Attacker.sol";

/// @notice Properties proved with Halmos in Section 3.7.7. Each check_ function
///         takes symbolic arguments: Halmos explores every value at once and
///         either proves the assertions or returns a counterexample.
contract VaultSpec is Test {
    address constant ALICE = address(0xA11CE);
    address constant BOB = address(0xB0B);

    /// A withdrawal pays the caller exactly the recorded balance, zeroes it,
    /// and leaves the other depositor's balance and funds untouched.
    function check_withdrawPaysRecordedBalance(uint256 a, uint256 b) public {
        vm.assume(a > 0 && a <= 1e30 && b > 0 && b <= 1e30);
        SecureVault vault = new SecureVault();
        vm.deal(ALICE, a);
        vm.deal(BOB, b);
        vm.prank(ALICE);
        vault.deposit{value: a}();
        vm.prank(BOB);
        vault.deposit{value: b}();

        uint256 recorded = vault.balances(ALICE);
        uint256 before = ALICE.balance;
        vm.prank(ALICE);
        vault.withdraw();

        assert(ALICE.balance - before == recorded);   // paid exactly the record
        assert(vault.balances(ALICE) == 0);
        assert(vault.balances(BOB) == b);
        assert(address(vault).balance == b);
    }

    /// Once the record is zero, no call to withdraw can pay anything.
    function check_secondWithdrawalPaysNothing(uint256 a) public {
        vm.assume(a > 0 && a <= 1e30);
        SecureVault vault = new SecureVault();
        vm.deal(ALICE, a);
        vm.startPrank(ALICE);
        vault.deposit{value: a}();
        vault.withdraw();
        uint256 before = ALICE.balance;
        try vault.withdraw() {} catch {}
        vm.stopPrank();
        assert(ALICE.balance == before);
    }

    /// A re-entering contract never leaves with more than it put in.
    function check_attackerGainsNothing(uint256 honest) public {
        vm.assume(honest >= 1 ether && honest <= 3 ether);
        _attack(address(new SecureVault()), honest);
    }

    /// The same property against the flawed vault: Halmos should refute it.
    function check_attackerGainsNothingWeak(uint256 honest) public {
        vm.assume(honest >= 1 ether && honest <= 3 ether);
        _attack(address(new VulnerableVault()), honest);
    }

    function _attack(address vault, uint256 honest) internal {
        vm.deal(BOB, honest);
        vm.prank(BOB);
        (bool ok,) = vault.call{value: honest}(abi.encodeWithSignature("deposit()"));
        require(ok);
        Attacker attacker = new Attacker(vault);
        vm.deal(address(this), 1 ether);
        try attacker.attack{value: 1 ether}() {} catch {}
        assert(address(attacker).balance <= 1 ether);  // never more than its deposit
    }
}
