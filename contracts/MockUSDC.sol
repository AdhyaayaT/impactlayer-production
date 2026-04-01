// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockUSDC
 * @dev Mock USDC token for LOCAL TESTING ONLY. Never deploy to mainnet.
 * USDC uses 6 decimals (not 18 like ETH).
 */
contract MockUSDC is ERC20, Ownable {
    constructor() ERC20("Mock USD Coin", "USDC") Ownable() {
        _mint(msg.sender, 1_000_000 * 10**6); // 1M USDC to deployer
        _transferOwnership(msg.sender);
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    // Only owner can mint — prevents arbitrary inflation even on testnet
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
