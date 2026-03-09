// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "./ImpactCreditUSDC.sol";

/**
 * @title EscrowManager
 * @dev Manages escrow for multiple ImpactCreditUSDC contracts
 * Provides additional escrow management and batch operations
 */
contract EscrowManager is Ownable, ReentrancyGuard {
    ImpactCreditUSDC public impactCredit;

    struct EscrowSummary {
        uint256 totalEscrowed;
        uint256 totalReleased;
        uint256 totalRefunded;
        uint256 activeCredits;
    }

    mapping(address => uint256) public donorContributions;
    mapping(address => uint256) public issuerReceipts;

    event FundsEscrowed(address indexed donor, uint256 amount);
    event FundsReleased(address indexed issuer, uint256 amount);
    event FundsRefunded(address indexed donor, uint256 amount);

    constructor(address _impactCredit, address initialOwner) Ownable() {
        impactCredit = ImpactCreditUSDC(_impactCredit);
        // Transfer ownership to initialOwner
        _transferOwnership(initialOwner);
    }

    /**
     * @dev Get escrow summary statistics
     */
    function getEscrowSummary() external view returns (EscrowSummary memory) {
        uint256 balance = impactCredit.getEscrowBalance();
        
        return EscrowSummary({
            totalEscrowed: balance,
            totalReleased: 0, // Would need additional tracking
            totalRefunded: 0, // Would need additional tracking
            activeCredits: balance
        });
    }

    /**
     * @dev Batch purchase multiple credits
     */
    function batchPurchaseCredits(uint256[] calldata tokenIds) external payable nonReentrant {
        uint256 totalCost = 0;
        
        for (uint256 i = 0; i < tokenIds.length; i++) {
            ImpactCreditUSDC.CreditInfo memory credit = impactCredit.getCreditInfo(tokenIds[i]);
            require(credit.status == ImpactCreditUSDC.CreditStatus.Issued, "Credit not available");
            totalCost += credit.price;
        }

        // Note: EscrowManager batch purchase needs to be updated for USDC
        // This would require USDC approval and transferFrom instead of msg.value
        // For now, this function is kept for reference but needs USDC implementation
        
        // USDC batch purchase would look like:
        // usdcToken.safeTransferFrom(msg.sender, address(impactCredit), totalCost);
        // Then call purchaseCredit for each tokenId
        
        emit FundsEscrowed(msg.sender, totalCost);

        emit FundsEscrowed(msg.sender, totalCost);
    }
}
