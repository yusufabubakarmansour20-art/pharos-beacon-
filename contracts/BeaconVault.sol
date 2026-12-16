// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice EXPERIMENTAL TESTNET-ONLY prototype. Not audited; never use real funds.
/// A contract owner can recover the vault's native currency after agent inactivity
/// and a grace period. This does not sponsor transactions or implement type 0x53.
contract BeaconVault {
    address public immutable owner;
    address public immutable agent;
    uint256 public immutable inactivityPeriod;
    uint256 public immutable gracePeriod;
    uint256 public lastCheckIn;
    uint256 public recoveryStartedAt;
    bool public recoveryPending;
    bool public recovered;

    event Deposited(address indexed depositor, uint256 amount);
    event CheckedIn(address indexed agent, uint256 timestamp, bool cancelledRecovery);
    event RecoveryStarted(uint256 timestamp, uint256 executableAt);
    event Recovered(address indexed owner, uint256 amount);
    error Unauthorized();
    error InvalidConfiguration();
    error AlreadyRecovered();
    error RecoveryAlreadyPending();
    error NotInactive();
    error NoRecoveryPending();
    error GracePeriodActive();
    error TransferFailed();

    constructor(address owner_, address agent_, uint256 inactivityPeriod_, uint256 gracePeriod_) payable {
        if (owner_ == address(0) || agent_ == address(0) || owner_ == agent_ || inactivityPeriod_ == 0 || gracePeriod_ == 0) revert InvalidConfiguration();
        owner = owner_; agent = agent_; inactivityPeriod = inactivityPeriod_; gracePeriod = gracePeriod_;
        lastCheckIn = block.timestamp;
        if (msg.value != 0) emit Deposited(msg.sender, msg.value);
    }
    receive() external payable {
        if (recovered) revert AlreadyRecovered();
        emit Deposited(msg.sender, msg.value);
    }
    function checkIn() external {
        if (msg.sender != agent) revert Unauthorized();
        if (recovered) revert AlreadyRecovered();
        bool cancelled = recoveryPending;
        lastCheckIn = block.timestamp;
        recoveryPending = false;
        recoveryStartedAt = 0;
        emit CheckedIn(msg.sender, block.timestamp, cancelled);
    }
    function startRecovery() external {
        if (msg.sender != owner) revert Unauthorized();
        if (recovered) revert AlreadyRecovered();
        if (recoveryPending) revert RecoveryAlreadyPending();
        if (block.timestamp < lastCheckIn || block.timestamp - lastCheckIn < inactivityPeriod) revert NotInactive();
        recoveryPending = true;
        recoveryStartedAt = block.timestamp;
        emit RecoveryStarted(block.timestamp, block.timestamp + gracePeriod);
    }
    function executeRecovery() external {
        if (msg.sender != owner) revert Unauthorized();
        if (recovered) revert AlreadyRecovered();
        if (!recoveryPending) revert NoRecoveryPending();
        if (block.timestamp < recoveryStartedAt || block.timestamp - recoveryStartedAt < gracePeriod) revert GracePeriodActive();
        recovered = true;
        recoveryPending = false;
        uint256 amount = address(this).balance;
        (bool success, ) = payable(owner).call{value: amount}("");
        if (!success) revert TransferFailed();
        emit Recovered(owner, amount);
    }
}
