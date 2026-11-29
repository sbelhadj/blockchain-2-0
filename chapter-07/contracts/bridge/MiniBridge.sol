// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from
    "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// @title BridgeVault
/// @notice Source side of a lock-and-mint bridge: holds the original tokens and
///         emits one numbered deposit per lock for the validators to sign.
contract BridgeVault {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    uint256 public nextDepositId;

    event Locked(uint256 indexed depositId, address indexed recipient, uint256 amount);

    constructor(IERC20 token_) {
        token = token_;
    }

    function lock(uint256 amount, address recipient) external returns (uint256 id) {
        id = nextDepositId++;
        token.safeTransferFrom(msg.sender, address(this), amount);
        emit Locked(id, recipient, amount);
    }
}

/// @title WrappedToken
/// @notice Destination side token. Only the bridge contract may mint it.
contract WrappedToken is ERC20 {
    address public immutable bridge;

    error OnlyBridge();

    constructor(address bridge_) ERC20("Wrapped Token", "wTKN") {
        bridge = bridge_;
    }

    function mint(address to, uint256 amount) external {
        if (msg.sender != bridge) revert OnlyBridge();
        _mint(to, amount);
    }
}

/// @title BridgeMinter
/// @notice Destination side: mints wrapped tokens when `threshold` of a fixed
///         validator set have signed a deposit. A daily cap bounds the damage
///         if the validators' keys are ever stolen.
contract BridgeMinter {
    using MessageHashUtils for bytes32;

    uint256 public constant SOURCE_CHAIN = 1;     // ids for the two simulated chains
    uint256 public constant DEST_CHAIN = 10;
    WrappedToken public immutable wrapped;
    uint256 public immutable threshold;
    uint256 public immutable dailyCap;
    mapping(address => bool) public isValidator;
    mapping(uint256 => bool) public processed;
    mapping(uint256 => uint256) public mintedOnDay;

    error AlreadyProcessed(uint256 depositId);
    error NotEnoughSignatures(uint256 valid, uint256 required);
    error CapExceeded(uint256 requested, uint256 remaining);

    event Minted(uint256 indexed depositId, address indexed recipient, uint256 amount);

    constructor(address[] memory validators, uint256 threshold_, uint256 dailyCap_) {
        for (uint256 i; i < validators.length; ++i) isValidator[validators[i]] = true;
        threshold = threshold_;
        dailyCap = dailyCap_;
        wrapped = new WrappedToken(address(this));
    }

    /// @notice The digest validators sign: both chain ids and this contract's
    ///         address, so a signature is valid for one route and one deposit only.
    function digest(uint256 depositId, address recipient, uint256 amount)
        public
        view
        returns (bytes32)
    {
        return keccak256(abi.encode(SOURCE_CHAIN, DEST_CHAIN, address(this),
            depositId, recipient, amount)).toEthSignedMessageHash();
    }

    function mint(
        uint256 depositId,
        address recipient,
        uint256 amount,
        bytes[] calldata sigs
    ) external {
        if (processed[depositId]) revert AlreadyProcessed(depositId);
        uint256 valid = _countValid(digest(depositId, recipient, amount), sigs);
        if (valid < threshold) revert NotEnoughSignatures(valid, threshold);
        uint256 day = block.timestamp / 1 days;
        uint256 remaining = dailyCap - mintedOnDay[day];
        if (amount > remaining) revert CapExceeded(amount, remaining);
        processed[depositId] = true;
        mintedOnDay[day] += amount;
        emit Minted(depositId, recipient, amount);
        wrapped.mint(recipient, amount);
    }

    /// @dev Signers must be validators and appear in strictly increasing address
    ///      order, which rules out counting one validator twice.
    function _countValid(bytes32 d, bytes[] calldata sigs)
        internal
        view
        virtual
        returns (uint256 valid)
    {
        address last;
        for (uint256 i; i < sigs.length; ++i) {
            address signer = ECDSA.recover(d, sigs[i]);
            if (signer <= last || !isValidator[signer]) continue;
            last = signer;
            ++valid;
        }
    }
}

/// @title BridgeMinterBuggy
/// @notice DELIBERATELY FLAWED: counts every validator signature it receives,
///         including the same validator's signature repeated.
contract BridgeMinterBuggy is BridgeMinter {
    constructor(address[] memory v, uint256 t, uint256 cap) BridgeMinter(v, t, cap) {}

    function _countValid(bytes32 d, bytes[] calldata sigs)
        internal
        view
        override
        returns (uint256 valid)
    {
        for (uint256 i; i < sigs.length; ++i) {
            if (isValidator[ECDSA.recover(d, sigs[i])]) ++valid;   // no duplicate check
        }
    }
}

/// @title RootInbox
/// @notice DELIBERATELY FLAWED, in the way Nomad's Replica was in August 2022:
///         a message passes if its proven root is confirmed, and the zero root
///         was confirmed at initialization. Every unproven message maps to zero.
contract RootInbox {
    WrappedToken public immutable wrapped;
    mapping(bytes32 => uint256) public confirmAt;         // root => time it became valid
    mapping(bytes32 => bytes32) public messages;          // message hash => proven root
    mapping(bytes32 => bool) public processed;

    error NotAcceptable(bytes32 root);

    constructor(bytes32 committedRoot) {
        wrapped = new WrappedToken(address(this));
        confirmAt[committedRoot] = 1;            // the flaw when committedRoot is 0
    }

    function acceptableRoot(bytes32 root) public view returns (bool) {
        uint256 t = confirmAt[root];
        return t != 0 && t <= block.timestamp;
    }

    function process(address recipient, uint256 amount, uint256 nonce) external {
        bytes32 h = keccak256(abi.encode(recipient, amount, nonce));
        if (processed[h] || !acceptableRoot(messages[h])) {
            revert NotAcceptable(messages[h]);
        }
        processed[h] = true;
        wrapped.mint(recipient, amount);
    }
}
