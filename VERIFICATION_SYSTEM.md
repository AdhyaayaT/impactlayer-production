# ImpactLayer Verification System

## Overview

ImpactLayer uses a **4-layer verification system** to ensure the integrity and accuracy of impact credits. This multi-layered approach provides transparency, accountability, and fraud prevention.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    VERIFICATION LAYERS                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Layer 1: School Attendance Records (Teachers)            │
│  Layer 2: Parent Confirmation (Parents via SMS/App)       │
│  Layer 3: Independent Audits (Third-party Auditors)       │
│  Layer 4: Oracle Submission (Blockchain)                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Verification Flow

### Step 1: Credit Lifecycle

1. **Program Creation**: Program Manager creates a program with:
   - Attendance threshold (e.g., 90% for Scenario 1)
   - Semester start/end dates
   - Price per credit
   - Total credits available

2. **Credit Issuance**: Program Manager issues credits for enrolled students
   - Each credit is linked to an anonymous student ID
   - Credits are minted as ERC721 NFTs
   - Status: `Issued`

3. **Credit Purchase**: Donors purchase credits with USDC
   - USDC is held in escrow (contract)
   - NFT is transferred to purchaser
   - Status: `Purchased`

### Step 2: Multi-Layer Data Collection (Off-Chain)

#### Layer 1: School Attendance Records
- **Who**: Teachers (with TEACHER role)
- **Where**: `/verification/attendance`
- **What**: Daily attendance records for each student
- **Storage**: Verification Service (off-chain database)
- **Data Format**:
  ```json
  {
    "studentId": "PROG-0-STU-001",
    "programId": 0,
    "attendanceRecords": [
      { "date": "2024-01-15", "present": true },
      { "date": "2024-01-16", "present": true }
    ]
  }
  ```

#### Layer 2: Parent Confirmation
- **Who**: Parents (with PARENT role)
- **Where**: `/verification/parent-confirm`
- **What**: SMS/mobile confirmation of attendance
- **Storage**: Verification Service
- **Data Format**:
  ```json
  {
    "studentId": "PROG-0-STU-001",
    "parentPhone": "+1234567890",
    "confirmed": true
  }
  ```

#### Layer 3: Independent Audits
- **Who**: Auditors (with AUDITOR role)
- **Where**: `/verification/audit`
- **What**: Random spot checks and verification reports
- **Storage**: Verification Service
- **Data Format**:
  ```json
  {
    "programId": 0,
    "auditReport": "Detailed findings...",
    "attendanceRate": 85.5,
    "spotChecks": 50,
    "verifiedAttendances": 45
  }
  ```

### Step 3: Data Aggregation & Calculation

The Verification Service aggregates data from all three layers:

1. **Calculate Attendance Rate**:
   - From Layer 1: Count present days / total days
   - From Layer 2: Parent confirmation rate
   - From Layer 3: Audit verification rate
   - **Weighted Average**: 70% attendance records + 30% parent confirmation

2. **Create Hashes**:
   - `attendanceHash`: Hash of all attendance records
   - `parentConfirmationHash`: Hash of parent confirmations
   - `auditHash`: Hash of audit reports

### Step 4: Oracle Submission (On-Chain)

The Verification Service (authorized as a data provider) calls:

```solidity
VerificationOracle.submitVerification(
    tokenId,              // Credit token ID
    attendanceHash,       // Hash of attendance data
    parentConfirmationHash, // Hash of parent confirmations
    auditHash,           // Hash of audit data
    attendanceRate       // Calculated percentage (0-100)
)
```

### Step 5: Outcome Determination

The `VerificationOracle` contract:

1. **Retrieves Program Threshold**:
   ```solidity
   uint256 threshold = impactCredit.getProgram(programId).attendanceThreshold;
   // Default: 85% if not set
   ```

2. **Compares Attendance Rate to Threshold**:
   - **If `attendanceRate >= threshold`**:
     ```solidity
     impactCredit.verifyOutcome(tokenId);
     ```
     - Status: `Verified`
     - **Payment Released**: USDC transferred from escrow to program issuer
     - Credit owner keeps the NFT
   
   - **If `attendanceRate < threshold`**:
     ```solidity
     impactCredit.markFailed(tokenId);
     ```
     - Status: `Failed`
     - **Refund Issued**: USDC refunded to purchaser
     - Credit is marked as failed

## Smart Contract Functions

### ImpactCreditUSDC Contract

```solidity
// Verify outcome (called by oracle)
function verifyOutcome(uint256 tokenId) external onlyAuthorizedVerifier {
    // 1. Check credit is purchased
    // 2. Mark as verified
    // 3. Release payment to issuer
    // 4. Update program stats
}

// Mark as failed (called by oracle)
function markFailed(uint256 tokenId) external onlyAuthorizedVerifier {
    // 1. Check credit is purchased
    // 2. Mark as failed
    // 3. Refund to purchaser
}
```

### VerificationOracle Contract

```solidity
// Submit verification data
function submitVerification(
    uint256 tokenId,
    bytes32 attendanceHash,
    bytes32 parentConfirmationHash,
    bytes32 auditHash,
    uint256 attendanceRate
) external onlyAuthorizedProvider {
    // 1. Store verification data
    // 2. Get program threshold
    // 3. Compare attendanceRate to threshold
    // 4. Call verifyOutcome() or markFailed()
}
```

## Access Control

### Roles Required

- **Teacher**: Can record attendance (`canRecordAttendance`)
- **Parent**: Can confirm attendance (`canConfirmAttendance`)
- **Auditor**: Can submit audit reports (`canSubmitAudit`)
- **Data Provider** (Oracle Service): Can submit to blockchain
- **Verifier**: Can call `verifyOutcome()` / `markFailed()`

### Authorization

- Teachers, Parents, Auditors: Assigned via `UserRoleRegistry`
- Oracle Service: Authorized via `VerificationOracle.setDataProvider()`
- Verifiers: Authorized via `ImpactCreditUSDC.setVerifier()`

## Example: Complete Verification Flow

### Scenario: "Stay-in-School" Program

1. **Program Created**:
   - Program ID: 0
   - Threshold: 90%
   - Semester: Jan 15 - May 15, 2024

2. **Credit Issued**:
   - Token ID: 1
   - Student: PROG-0-STU-001
   - Price: 30 USDC

3. **Credit Purchased**:
   - Donor buys credit for 30 USDC
   - USDC held in escrow
   - Status: `Purchased`

4. **Data Collection** (Over Semester):
   - **Layer 1**: Teacher records 92% attendance (92/100 days)
   - **Layer 2**: Parent confirms 95% of weeks
   - **Layer 3**: Auditor verifies 45/50 spot checks (90%)

5. **Calculation**:
   - Weighted: (92% × 0.7) + (95% × 0.3) = **92.9%**
   - **Result**: 92.9% ≥ 90% threshold ✅

6. **Oracle Submission**:
   ```javascript
   await verificationOracle.submitVerification(
       1,                    // tokenId
       attendanceHash,      // Hash of records
       parentHash,          // Hash of confirmations
       auditHash,           // Hash of audits
       929                  // 92.9% (as integer: 929 = 92.9%)
   );
   ```

7. **Outcome**:
   - `verifyOutcome(1)` is called
   - Status: `Verified`
   - **30 USDC released to program issuer**
   - Donor keeps NFT

## Verification Dashboard

Users can view verification status at `/verification/dashboard`:

- Enter Token ID
- View all 4 verification layers
- See attendance rate vs threshold
- Check payment/refund status

## Security Features

1. **Hashed Data**: Only hashes stored on-chain (privacy-preserving)
2. **Multi-Layer Verification**: Reduces single point of failure
3. **Program-Specific Thresholds**: Flexible per program
4. **Authorized Providers**: Only trusted oracle can submit
5. **Immutable Records**: Once verified, cannot be changed

## Current Implementation Status

✅ **Implemented**:
- All 4 verification layers (UI + API)
- Verification Oracle contract
- Outcome determination logic
- Payment release / refund mechanism
- Verification dashboard

⚠️ **PoC Limitations**:
- Verification Service uses in-memory storage (needs database)
- Oracle submission is manual (needs automation)
- SMS integration is simulated (needs Twilio setup)
- No automatic end-of-semester trigger (needs cron job)

## Next Steps for Production

1. **Database Integration**: Replace in-memory storage with PostgreSQL/MongoDB
2. **Automated Oracle**: Cron job to aggregate and submit at semester end
3. **SMS Integration**: Real Twilio integration for parent confirmations
4. **Event Monitoring**: Listen for `CreditPurchased` events to start tracking
5. **Notification System**: Alert stakeholders at key milestones
