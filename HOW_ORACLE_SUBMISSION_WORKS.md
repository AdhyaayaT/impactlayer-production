# How Oracle Submission Works

## Overview

**Oracle Submission** is **Layer 4** of the 4-layer verification system. It aggregates all verification data from the first 3 layers and submits it to the blockchain as hashed data.

## When Oracle Submission Starts

Oracle Submission is **manual** - it doesn't happen automatically. You need to **click a button** to trigger it.

### Prerequisites

Before Oracle Submission can start, all other layers must be complete:
- ✅ **School Attendance Records** - Complete
- ✅ **Parent Confirmation** - Complete  
- ✅ **Independent Audits** - Complete

Once all 3 layers are complete, a **"Submit to Blockchain"** button appears on the verification dashboard.

## How It Works

### Step 1: Click "Submit to Blockchain" Button

1. Go to `/verification/dashboard`
2. Enter token ID (e.g., `0`)
3. Wait for all 3 verification layers to show "Complete"
4. A button will appear: **"Submit to Blockchain"**
5. Click the button

### Step 2: What Happens Behind the Scenes

When you click the button, the verification service:

1. **Aggregates all verification data**:
   - Collects attendance records for the student
   - Collects parent confirmations for the student
   - Collects audit reports for the program

2. **Calculates attendance rate**:
   - Calculates from attendance records (present days / total days)
   - Applies parent confirmation weighting (70% attendance + 30% parent confirmation)
   - Uses audit-reported rate if available

3. **Hashes the data**:
   - Creates hash of attendance records: `attendanceHash`
   - Creates hash of parent confirmations: `parentConfirmationHash`
   - Creates hash of audit reports: `auditHash`

4. **Submits to blockchain**:
   - Calls `VerificationOracle.submitVerification()` contract function
   - Passes: `tokenId`, `attendanceHash`, `parentConfirmationHash`, `auditHash`, `attendanceRate`
   - Waits for transaction confirmation

5. **Verifies outcome**:
   - Checks if `attendanceRate >= program.attendanceThreshold` (e.g., 85%)
   - If yes: Calls `impactCredit.verifyOutcome(tokenId)` → Credit status becomes "Verified"
   - If no: Calls `impactCredit.markFailed(tokenId)` → Credit status becomes "Failed"

### Step 3: Result

After submission:
- ✅ **Oracle Submission** status changes to **"Complete"** (green checkmark)
- The credit's on-chain status is updated:
  - **Verified** if attendance rate meets threshold
  - **Failed** if attendance rate is below threshold
- Payment is released (if verified) or refunded (if failed)

## Technical Details

### API Endpoint

```
POST /api/verify/aggregate-and-submit/:tokenId
```

**Request**: No body needed (tokenId is in URL)

**Response**:
```json
{
  "success": true,
  "message": "Verification aggregated and submitted to blockchain successfully",
  "transactionHash": "0x...",
  "blockNumber": 12345,
  "attendanceRate": 92.5,
  "dataSummary": {
    "attendanceRecords": 1,
    "parentConfirmations": 1,
    "auditReports": 1
  }
}
```

### Smart Contract Function

```solidity
function submitVerification(
    uint256 tokenId,
    bytes32 attendanceHash,
    bytes32 parentConfirmationHash,
    bytes32 auditHash,
    uint256 attendanceRate  // e.g., 929 = 92.9%
) external onlyAuthorizedProvider
```

### Requirements

For Oracle Submission to work:

1. **Verification service must be configured**:
   ```env
   VERIFICATION_ORACLE_ADDRESS=0x...
   PRIVATE_KEY=0x...
   RPC_URL=http://localhost:8545
   ```

2. **Oracle service address must be authorized**:
   - The address signing the transaction must be authorized in `VerificationOracle` contract
   - Call `setDataProvider(oracleAddress, true)` as contract owner

3. **All 3 layers must be complete**:
   - Attendance records submitted
   - Parent confirmation submitted
   - Audit report submitted

## Current Status

### ✅ Working
- Button appears when all 3 layers are complete
- Aggregation logic collects all verification data
- Hashes are calculated correctly
- Transaction is submitted to blockchain
- Status updates after submission

### ⚠️ Requirements
- Verification service must have blockchain credentials configured
- Oracle address must be authorized in the contract
- All verification data must be submitted first

## How to Test

1. **Submit all 3 layers** (attendance, parent confirmation, audit)
2. **Go to dashboard** with token ID 0
3. **See all 3 layers show "Complete"**
4. **Click "Submit to Blockchain" button**
5. **Wait for transaction confirmation**
6. **See Oracle Submission change to "Complete"**
7. **Check credit status** - should be "Verified" if attendance rate >= threshold

## Summary

**Oracle Submission starts when you click the "Submit to Blockchain" button** after all 3 verification layers are complete. It aggregates all data, hashes it, submits to blockchain, and updates the credit's verification status.
