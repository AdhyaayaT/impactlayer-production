// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./ImpactCreditUSDC.sol";

/**
 * @title VerificationOracle
 * @dev Oracle contract for submitting verified attendance data to blockchain
 * This contract receives hashed verification data and submits outcomes to ImpactCreditUSDC
 */
contract VerificationOracle is Ownable {
    ImpactCreditUSDC public impactCredit;

    struct VerificationData {
        uint256 tokenId;
        bytes32 attendanceHash;      // Hash of attendance records
        bytes32 parentConfirmationHash; // Hash of parent confirmations
        bytes32 auditHash;           // Hash of audit reports
        uint256 attendanceRate;      // Tenths of a percent (e.g., 929 = 92.9%, 850 = 85.0%)
        uint256 timestamp;
        bool verified;
    }

    mapping(uint256 => VerificationData) public verifications;
    mapping(address => bool) public authorizedDataProviders;
    
    // Attendance thresholds are stored as whole-number percentages (e.g., 85 = 85%)
    // but attendanceRate is submitted in tenths (e.g., 850 = 85.0%, 929 = 92.9%).
    // Always compare: attendanceRate >= threshold * 10
    uint256 public constant DEFAULT_ATTENDANCE_THRESHOLD = 85;

    event VerificationSubmitted(
        uint256 indexed tokenId,
        bytes32 attendanceHash,
        uint256 attendanceRate
    );
    event DataProviderAuthorized(address indexed provider, bool authorized);

    modifier onlyAuthorizedProvider() {
        require(
            authorizedDataProviders[msg.sender],
            "Not authorized data provider"
        );
        _;
    }

    constructor(address _impactCredit, address initialOwner) Ownable() {
        impactCredit = ImpactCreditUSDC(_impactCredit);
        // Transfer ownership to initialOwner
        _transferOwnership(initialOwner);
    }

    /**
     * @dev Submit verification data for a credit
     * This would be called by the oracle service after aggregating data from:
     * - School attendance records
     * - Parent confirmations
     * - Independent audits
     */
    function submitVerification(
        uint256 tokenId,
        bytes32 attendanceHash,
        bytes32 parentConfirmationHash,
        bytes32 auditHash,
        uint256 attendanceRate
    ) external onlyAuthorizedProvider {
        require(!verifications[tokenId].verified, "Already verified");

        verifications[tokenId] = VerificationData({
            tokenId: tokenId,
            attendanceHash: attendanceHash,
            parentConfirmationHash: parentConfirmationHash,
            auditHash: auditHash,
            attendanceRate: attendanceRate,
            timestamp: block.timestamp,
            verified: true
        });

        // Get program-specific threshold from the credit
        // Use program-specific threshold, or default if not set
        uint256 programId = impactCredit.getCreditInfo(tokenId).programId;
        uint256 threshold = impactCredit.getProgram(programId).attendanceThreshold;
        if (threshold == 0) {
            threshold = DEFAULT_ATTENDANCE_THRESHOLD;
        }
        
        // attendanceRate is in tenths of a percent (e.g., 929 = 92.9%)
        // threshold is a whole-number percent (e.g., 85 = 85%) — multiply by 10 to align scales
        if (attendanceRate >= threshold * 10) {
            impactCredit.verifyOutcome(tokenId);
        } else {
            impactCredit.markFailed(tokenId);
        }

        emit VerificationSubmitted(tokenId, attendanceHash, attendanceRate);
    }

    /**
     * @dev Authorize data providers (oracle service addresses)
     */
    function setDataProvider(address provider, bool authorized) external onlyOwner {
        authorizedDataProviders[provider] = authorized;
        emit DataProviderAuthorized(provider, authorized);
    }

    /**
     * @dev Get verification data for a credit
     */
    function getVerification(uint256 tokenId) external view returns (VerificationData memory) {
        return verifications[tokenId];
    }
}
