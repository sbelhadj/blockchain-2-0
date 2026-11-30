// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title KingOfTheHill
/// @notice DELIBERATELY FLAWED: do not deploy. Whoever pays more than the current
///         bid becomes king, and the previous king is refunded in the same call.
contract KingOfTheHill {
    address public king;
    uint256 public bid;

    error BidTooLow(uint256 sent, uint256 required);
    error RefundFailed();

    function claim() external payable {
        if (msg.value <= bid) revert BidTooLow(msg.value, bid + 1);
        address previous = king;
        uint256 refund = bid;
        king = msg.sender;
        bid = msg.value;
        if (previous != address(0)) {
            // Push: if this one refund fails, the whole claim fails.
            (bool ok,) = previous.call{value: refund}("");
            if (!ok) revert RefundFailed();
        }
    }
}

/// @title KingBlocker
/// @notice DELIBERATELY MALICIOUS: becomes king, then refuses every refund.
contract KingBlocker {
    function attack(KingOfTheHill game) external payable {
        game.claim{value: msg.value}();
    }

    receive() external payable {
        revert();
    }
}

/// @title KingOfTheHillPull
/// @notice The same game with pull refunds: an outbid king withdraws later.
contract KingOfTheHillPull {
    address public king;
    uint256 public bid;
    mapping(address => uint256) public refunds;

    error BidTooLow(uint256 sent, uint256 required);
    error NothingToWithdraw();
    error TransferFailed();

    function claim() external payable {
        if (msg.value <= bid) revert BidTooLow(msg.value, bid + 1);
        if (king != address(0)) refunds[king] += bid;          // record, do not send
        king = msg.sender;
        bid = msg.value;
    }

    function withdraw() external {
        uint256 amount = refunds[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        refunds[msg.sender] = 0;
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}

/// @title RewardList
/// @notice DELIBERATELY FLAWED: do not deploy. Anyone may register a payee, and
///         distribute() visits every payee in one transaction.
contract RewardList {
    address[] public payees;
    mapping(address => uint256) public credit;

    function register(address payee) external {
        payees.push(payee);
    }

    function payeeCount() external view returns (uint256) {
        return payees.length;
    }

    function distribute() external {
        for (uint256 i = 0; i < payees.length; i++) {
            credit[payees[i]] += 1;                  // one storage write per payee
        }
    }
}

/// @title RewardSpammer
/// @notice Registers many throwaway payees per transaction.
contract RewardSpammer {
    function spam(RewardList list, uint256 start, uint256 count) external {
        for (uint256 i = start; i < start + count; i++) {
            list.register(address(uint160(0x100000 + i)));
        }
    }
}

/// @title RewardListPaged
/// @notice The fix: distribute in bounded pages and remember where to resume.
contract RewardListPaged {
    uint256 public constant MAX_PAGE = 200;
    address[] public payees;
    mapping(address => uint256) public credit;
    uint256 public cursor;

    error PageTooLarge(uint256 size);

    function register(address payee) external {
        payees.push(payee);
    }

    function distribute(uint256 count) external {
        if (count > MAX_PAGE) revert PageTooLarge(count);
        uint256 end = cursor + count;
        if (end > payees.length) end = payees.length;
        for (uint256 i = cursor; i < end; ++i) {
            credit[payees[i]] += 1;
        }
        cursor = end == payees.length ? 0 : end;                // wrap for the next round
    }
}
