# Pharos Beacon

Pharos Beacon is an experimental agent inactivity-recovery app for the
Build Gasless on Pharos challenge, Track 3.

An agent checks in periodically. If it misses the inactivity deadline,
the owner can start recovery. The agent can cancel recovery by checking
in during a grace period. After that period, the owner can recover the
vault's native testnet currency.

## Current status

- Contract deployed on Pharos Atlantic Testnet.
- Source verification is pending: PharosScan returned "Failed to fetch."
- Gasless sponsorship and the connected interface are not complete.
- This is an unaudited prototype. Do not use it with real funds.

Contract: 0x46aF1fe361197b7Fa8459D62419bb793dFB3352E

Explorer: https://atlantic.pharosscan.xyz/address/0x46aF1fe361197b7Fa8459D62419bb793dFB3352E

## Source

The Solidity contract is in `contracts/BeaconVault.sol`.
