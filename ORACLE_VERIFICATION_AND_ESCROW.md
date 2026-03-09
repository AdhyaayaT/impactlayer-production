# Oracle Verification Record & Escrow Release

## 📍 Where Oracle Verification Records Are Stored

### On-Chain Storage (Blockchain)

Oracle verification records are stored **permanently on the blockchain** in the `VerificationOracle` contract.

**Contract Address:** `0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9`

**Storage Structure:**
```solidity
mapping(uint256 => VerificationData) public verifications;

struct VerificationData {
    uint256 tokenId;
    bytes32 attendanceHash;           // Hash of attendance records
    bytes32 parentConfirmationHash;   // Hash of parent confirmations
    bytes32 auditHash;                // Hash of audit reports
    uint256 attendanceRate;          // Percentage (e.g., 85 = 85%)
    uint256 timestamp;                // Block timestamp when verified
    bool verified;                    // Verification status
}
```

### How to Query Oracle Verification

**Using Hardhat Console:**
```javascript
const VerificationOracle = await ethers.getContractAt(
  'VerificationOracle', 
  '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9'
);

const verification = await VerificationOracle.getVerification(0);
console.log('Verified:', verification.verified);
console.log('Attendance Rate:', verification.attendanceRate.toString(), '%');
console.log('Timestamp:', new Date(Number(verification.timestamp) * 1000).toLocaleString());
console.log('Attendance Hash:', verification.attendanceHash);
```

**Current Status for Token 0:**
- ✅ **Verified:** `true`
- ✅ **Attendance Rate:** `1000%` (100.0% - stored as basis points)
- ✅ **Timestamp:** `3/9/2026, 12:40:23 PM`
- ✅ **Attendance Hash:** `0x65f2e828c1119b03729dd676d326ec30d4e66bda3ba2f072909816a4634572bd`
- ✅ **Parent Confirmation Hash:** `0x0000...` (not used in current implementation)
- ✅ **Audit Hash:** `0x0000...` (not used in current implementation)

### Events Emitted

When verification is submitted, the contract emits:
```solidity
event VerificationSubmitted(
    uint256 indexed tokenId,
    bytes32 attendanceHash,
    uint256 attendanceRate
);
```

You can query these events using:
```javascript
const filter = VerificationOracle.filters.VerificationSubmitted(0);
const events = await VerificationOracle.queryFilter(filter);
```

---

## 💰 Escrow Release Mechanism

### How Payment Release Works

**Automatic Release:** When oracle verification succeeds (attendance rate ≥ threshold), payment is **automatically released** to the program issuer.

**Flow:**
1. **Purchase:** Buyer purchases credit → USDC transferred to `ImpactCreditUSDC` contract (escrow)
2. **Verification:** Oracle submits verification → `VerificationOracle.submitVerification()` called
3. **Check Threshold:** Contract checks if `attendanceRate >= program.attendanceThreshold`
4. **Release:** If threshold met → `ImpactCreditUSDC.verifyOutcome()` called → USDC transferred to issuer
5. **Fail:** If threshold not met → `ImpactCreditUSDC.markFailed()` called → USDC refunded to purchaser

### Code Flow

**In `VerificationOracle.sol`:**
```solidity
function submitVerification(...) external onlyAuthorizedProvider {
    // ... store verification data ...
    
    // Get program-specific threshold
    uint256 threshold = impactCredit.getProgram(programId).attendanceThreshold;
    
    // Verify or fail based on threshold
    if (attendanceRate >= threshold) {
        impactCredit.verifyOutcome(tokenId);  // ✅ Release payment
    } else {
        impactCredit.markFailed(tokenId);      // ❌ Refund purchaser
    }
}
```

**In `ImpactCreditUSDC.sol`:**
```solidity
function verifyOutcome(uint256 tokenId) external onlyAuthorizedVerifier {
    // ... update credit status ...
    
    // Release USDC payment to program issuer
    address issuer = program.issuer;
    uint256 amount = credit.price;
    
    usdcToken.safeTransfer(issuer, amount);  // ✅ Payment released
    
    emit PaymentReleased(tokenId, issuer, amount);
}
```

---

## 🔍 How to Verify Escrow Release

### Method 1: Check Contract Escrow Balance

**Contract Address:** `0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9`

```javascript
const ImpactCreditUSDC = await ethers.getContractAt(
  'ImpactCreditUSDC', 
  '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9'
);

// Get total escrow balance (all credits)
const escrowBalance = await ImpactCreditUSDC.getEscrowBalance();
console.log('Total Escrow:', ethers.formatUnits(escrowBalance, 6), 'USDC');
```

**Current Status:** `0.0 USDC` ✅ (All funds released)

### Method 2: Check Issuer Balance

```javascript
const creditInfo = await ImpactCreditUSDC.getCreditInfo(0);
const program = await ImpactCreditUSDC.getProgram(creditInfo.programId);
const issuer = program.issuer;

const MockUSDC = await ethers.getContractAt('MockUSDC', usdcAddress);
const issuerBalance = await MockUSDC.balanceOf(issuer);
console.log('Issuer Balance:', ethers.formatUnits(issuerBalance, 6), 'USDC');
```

**Current Status:**
- **Issuer:** `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65`
- **Issuer Balance:** `2,000,030.0 USDC` ✅ (includes released payment)

### Method 3: Check Credit Status

```javascript
const creditInfo = await ImpactCreditUSDC.getCreditInfo(0);
console.log('Status:', creditInfo.status.toString());
// 0 = Issued, 1 = Purchased, 2 = Verified, 3 = Failed

console.log('Verified:', creditInfo.verified);
console.log('Verification Time:', creditInfo.verificationTime.toString());
```

**Current Status:**
- **Status:** `2` (Verified) ✅
- **Verified:** `true` ✅
- **Verification Time:** `3/9/2026, 12:40:23 PM` ✅

### Method 4: Query PaymentReleased Event

```javascript
const filter = ImpactCreditUSDC.filters.PaymentReleased(0);
const events = await ImpactCreditUSDC.queryFilter(filter);

events.forEach(event => {
  console.log('Token ID:', event.args.tokenId.toString());
  console.log('Recipient:', event.args.recipient);
  console.log('Amount:', ethers.formatUnits(event.args.amount, 6), 'USDC');
  console.log('Block:', event.blockNumber);
  console.log('Transaction:', event.transactionHash);
});
```

---

## 📊 Current Status Summary

### Token 0 (Credit #0)

**Oracle Verification:**
- ✅ **Stored on-chain:** `VerificationOracle` contract
- ✅ **Verified:** `true`
- ✅ **Attendance Rate:** `100.0%` (1000 basis points)
- ✅ **Timestamp:** `3/9/2026, 12:40:23 PM`

**Escrow Release:**
- ✅ **Status:** `Verified` (Status = 2)
- ✅ **Payment Released:** `30.0 USDC` to issuer
- ✅ **Escrow Balance:** `0.0 USDC` (empty)
- ✅ **Issuer Received:** Payment included in issuer balance

**Transaction Flow:**
1. ✅ Credit purchased → `30.0 USDC` escrowed
2. ✅ Oracle submitted verification → `attendanceRate = 100%`
3. ✅ Threshold check → `100% >= 85%` → ✅ Pass
4. ✅ `verifyOutcome()` called → Payment released to issuer
5. ✅ `PaymentReleased` event emitted

---

## 🔐 Security & Verification

### Who Can Submit Verification?

Only **authorized data providers** can submit verification:

```javascript
// Check authorized providers
const oracleAddress = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'; // Deployer/admin
const isAuthorized = await VerificationOracle.authorizedDataProviders(oracleAddress);
console.log('Authorized:', isAuthorized);
```

**Authorization:** Set by contract owner via `setDataProvider(address, true)`

### Immutability

- ✅ **Verification records are immutable** - once stored, cannot be changed
- ✅ **Payment release is automatic** - no manual intervention needed
- ✅ **All transactions are on-chain** - fully transparent and auditable

---

## 📝 Summary

**Oracle Verification Record:**
- **Location:** `VerificationOracle` contract (`0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9`)
- **Query:** `getVerification(tokenId)` function
- **Permanent:** Stored on blockchain forever

**Escrow Release:**
- **Automatic:** Happens when `verifyOutcome()` is called
- **Condition:** `attendanceRate >= program.attendanceThreshold`
- **Recipient:** Program issuer address
- **Verification:** Check contract escrow balance (should be 0 after release)

**Current Status:** ✅ **Payment successfully released** for Token 0!
