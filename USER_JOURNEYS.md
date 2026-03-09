# ImpactLayer User Journeys

## Overview
ImpactLayer has multiple actors working together to create a transparent, outcome-based financing system. Each actor has a distinct role and journey through the platform.

---

## 🎯 Actor 1: Donor (Impact Credit Purchaser)

### Goal
Purchase impact credits to fund child development programs and track verified outcomes.

### Journey Steps

#### 1. **Discovery & Onboarding**
- **Action**: Visits ImpactLayer marketplace (http://localhost:3000)
- **Sees**: Dashboard with platform statistics
  - Total Credits Issued: 2,500
  - Credits Verified: 1,850
  - Funds Escrowed: Real-time ETH balance
  - Children Supported: 1,850
- **Action**: Connects wallet (MetaMask/RainbowKit)
- **Result**: Wallet connected, can now view programs

#### 2. **Browse Programs**
- **Action**: Views "Available Programs" section
- **Sees**: Program cards showing:
  - Program name (e.g., "Rural Education Continuity Program")
  - Location (e.g., "Nepal")
  - Price per credit ($30)
  - Credits issued vs purchased (progress bar)
  - Verification rate (e.g., 80%)
- **Action**: Clicks on a program card to see details

#### 3. **Purchase Credits**
- **Action**: Clicks "Purchase Credits" button
- **Sees**: Purchase modal opens
- **Action**: Selects quantity (e.g., 10 credits)
- **Sees**: 
  - Price per credit: $30
  - Total: $300
- **Action**: Clicks "Purchase" button
- **System**: 
  - Calls `purchaseCredit(tokenId)` smart contract function
  - Funds transferred to escrow
  - NFT transferred to donor's wallet
  - Credit status changes: Issued → Purchased
- **Result**: Receives confirmation, owns impact credit NFT

#### 4. **Track Verification**
- **Action**: Waits for academic term (4 months)
- **Action**: Visits `/verification` page
- **Action**: Enters token ID
- **Sees**: 
  - Verification status (Pending/Verified/Failed)
  - Attendance rate percentage
  - Threshold comparison (85%)
- **System**: Shows real-time verification status

#### 5. **Outcome Resolution**
**If Verified (≥85% attendance):**
- **System**: Smart contract automatically:
  - Changes status: Purchased → Verified
  - Releases payment to NGO
  - Updates verification metrics
- **Donor Sees**: Credit marked as "Verified"
- **Result**: Impact achieved, payment released

**If Failed (<85% attendance):**
- **System**: Smart contract automatically:
  - Changes status: Purchased → Failed
  - Refunds payment to donor
- **Donor Sees**: Credit marked as "Failed", refund received
- **Result**: Money returned, no impact achieved

### Key Touchpoints
- **Frontend**: Homepage, Program cards, Purchase modal, Verification page
- **Smart Contract**: `purchaseCredit()`, `getCreditInfo()`
- **Blockchain**: NFT ownership, escrow balance

---

## 🏫 Actor 2: NGO / Program Issuer

### Goal
Create impact programs, issue credits, and receive funding when outcomes are verified.

### Journey Steps

#### 1. **Program Creation**
- **Action**: Connects wallet as program issuer
- **Action**: Calls `createProgram()` smart contract function with:
  - Program name: "Rural Education Continuity Program"
  - Description: "Supporting school attendance in rural Nepal"
  - Location: "Nepal"
  - Price per credit: $30 (in ETH/wei)
  - Total credits: 500
- **System**: 
  - Creates new program with unique ID
  - Sets issuer address
  - Program status: Active
- **Result**: Program created, ready to issue credits

#### 2. **Credit Issuance**
- **Action**: Calls `issueCredits(programId, count)` function
- **Example**: Issues 100 credits for program ID 0
- **System**:
  - Mints 100 ERC721 NFTs
  - Each NFT represents 1 child's attendance commitment
  - NFTs initially owned by issuer
  - Credits status: Issued
- **Result**: 100 credits available for purchase

#### 3. **Monitor Sales**
- **Action**: Checks program dashboard
- **Sees**:
  - Credits issued: 100
  - Credits purchased: 75
  - Credits verified: 60
  - Funds in escrow: Real-time balance
- **Action**: Tracks progress toward funding goal

#### 4. **Receive Payments**
- **Action**: Waits for verification period (4 months)
- **System**: When credits verified:
  - Smart contract automatically releases payment
  - Funds transferred from escrow to issuer address
  - Payment event emitted
- **Sees**: Payment received in wallet
- **Result**: Funding received for verified outcomes

### Key Touchpoints
- **Smart Contract**: `createProgram()`, `issueCredits()`, `getProgram()`
- **Blockchain**: Program ownership, credit issuance events
- **Frontend**: (Future: Program management dashboard)

---

## ✅ Actor 3: Verifier / Oracle Service

### Goal
Aggregate verification data from multiple sources and submit verified outcomes to blockchain.

### Journey Steps

#### 1. **Receive Attendance Data**
- **Source**: School attendance records (Layer 1)
- **Action**: Receives POST request to `/api/attendance/submit`
- **Data**: 
  ```json
  {
    "studentId": "123",
    "programId": 0,
    "attendanceRecords": [
      { "date": "2024-01-15", "present": true },
      { "date": "2024-01-16", "present": true }
    ]
  }
  ```
- **System**: Stores attendance records

#### 2. **Receive Parent Confirmations**
- **Source**: Parent SMS/mobile confirmations (Layer 2)
- **Action**: Receives POST request to `/api/attendance/parent-confirm`
- **Data**:
  ```json
  {
    "studentId": "123",
    "parentPhone": "+9771234567890",
    "confirmed": true
  }
  ```
- **System**: Stores parent confirmations

#### 3. **Receive Audit Reports**
- **Source**: Independent auditors (Layer 3)
- **Action**: Receives POST request to `/api/attendance/audit`
- **Data**:
  ```json
  {
    "programId": 0,
    "auditReport": "...",
    "attendanceRate": 87
  }
  ```
- **System**: Stores audit data

#### 4. **Aggregate & Calculate**
- **Action**: Verification service aggregates all data
- **System**: `attendanceVerifier.ts` calculates:
  - Base attendance rate from records (70% weight)
  - Parent confirmation rate (30% weight)
  - Audit adjustments if discrepancy >10%
  - Final attendance rate percentage
- **Result**: Calculated attendance rate (e.g., 87%)

#### 5. **Submit to Blockchain**
- **Action**: Calls `/api/verify/submit-to-blockchain`
- **System**:
  - Hashes all verification data
  - Creates attendance hash, parent hash, audit hash
  - Calls `VerificationOracle.submitVerification()`:
    - Token ID
    - Hashed data
    - Attendance rate
- **Smart Contract**: 
  - If attendanceRate ≥ 85%: Calls `verifyOutcome()`
  - If attendanceRate < 85%: Calls `markFailed()`
- **Result**: Outcome recorded on blockchain

### Key Touchpoints
- **API Endpoints**: `/api/attendance/*`, `/api/verify/*`
- **Smart Contract**: `VerificationOracle.submitVerification()`
- **Service**: `attendanceVerifier.ts` calculation logic

---

## 👨‍🏫 Actor 4: Teacher / School Administrator

### Goal
Record daily student attendance digitally for verification.

### Journey Steps

#### 1. **Daily Attendance Recording**
- **Action**: Opens mobile/web interface (future implementation)
- **Action**: Records attendance for each student:
  - Student ID
  - Date
  - Present/Absent status
- **Action**: Submits attendance data
- **System**: Sends POST to `/api/attendance/submit`
- **Data Structure**:
  ```json
  {
    "studentId": "123",
    "programId": 0,
    "attendanceRecords": [
      { "date": "2024-01-15", "present": true },
      { "date": "2024-01-16", "present": false }
    ]
  }
  ```
- **Result**: Attendance recorded in system

#### 2. **Ongoing Recording**
- **Action**: Continues daily recording throughout term (4 months)
- **System**: Accumulates attendance records
- **Result**: Complete attendance history for verification

### Key Touchpoints
- **API**: `/api/attendance/submit`
- **Future**: Mobile app for teachers
- **Data**: Attendance records stored for verification

---

## 👨‍👩‍👧 Actor 5: Parent / Guardian

### Goal
Verify their child's attendance through SMS or mobile app.

### Journey Steps

#### 1. **Receive Verification Request**
- **Action**: Receives SMS or notification
- **Message**: "Please confirm your child's school attendance for this week"
- **Action**: Responds via SMS or mobile app

#### 2. **Confirm Attendance**
- **Action**: Confirms attendance status
- **System**: Sends POST to `/api/attendance/parent-confirm`
- **Data**:
  ```json
  {
    "studentId": "123",
    "parentPhone": "+9771234567890",
    "confirmed": true
  }
  ```
- **Result**: Parent confirmation recorded

#### 3. **Ongoing Verification**
- **Action**: Receives periodic verification requests
- **Action**: Confirms attendance throughout term
- **Result**: Multiple confirmations contribute to verification

### Key Touchpoints
- **API**: `/api/attendance/parent-confirm`
- **Future**: SMS integration, mobile app
- **Weight**: 30% of final verification calculation

---

## 🔍 Actor 6: Independent Auditor

### Goal
Perform random spot checks to verify attendance accuracy.

### Journey Steps

#### 1. **Conduct Spot Checks**
- **Action**: Visits schools randomly
- **Action**: Verifies actual attendance vs records
- **Action**: Documents findings

#### 2. **Submit Audit Report**
- **Action**: Submits audit data
- **System**: Sends POST to `/api/attendance/audit`
- **Data**:
  ```json
  {
    "programId": 0,
    "auditReport": "Spot checked 20 students, 18 verified present",
    "attendanceRate": 90
  }
  ```
- **Result**: Audit data stored

#### 3. **Impact on Verification**
- **System**: If audit shows significant discrepancy (>10%):
  - Adjusts final attendance rate
  - Uses 60% records + 40% audit weighting
- **Result**: More accurate verification

### Key Touchpoints
- **API**: `/api/attendance/audit`
- **Weight**: Used for adjustment if discrepancy detected
- **Purpose**: Third-party validation layer

---

## 🔄 Complete Flow Example

### Scenario: 100 Credits for Nepal Education Program

1. **NGO** creates program, issues 100 credits
2. **Donors** purchase 80 credits → $2,400 in escrow
3. **Teachers** record daily attendance for 4 months
4. **Parents** confirm attendance via SMS
5. **Auditors** perform spot checks
6. **Oracle Service** aggregates all data:
   - Calculates attendance rate: 87%
   - Hashes verification data
   - Submits to blockchain
7. **Smart Contract** verifies (87% ≥ 85%):
   - Marks credits as Verified
   - Releases $2,400 to NGO
   - Updates metrics
8. **Donors** see verified status
9. **NGO** receives payment

---

## 📊 Key Metrics Tracked

- **Credits Issued**: Total credits created
- **Credits Purchased**: Credits bought by donors
- **Credits Verified**: Credits with verified outcomes
- **Funds Escrowed**: Money held in smart contract
- **Children Supported**: Number of children with verified outcomes
- **Verification Rate**: Percentage of purchased credits verified
- **Attendance Rate**: Average attendance percentage per credit

---

## 🎯 User Interface Access Points

### Donors
- Homepage marketplace
- Program browsing
- Purchase modal
- Verification status page

### NGOs (Future)
- Program creation interface
- Credit issuance dashboard
- Payment tracking
- Program analytics

### Verifiers
- API endpoints
- Oracle service dashboard (future)
- Verification submission interface

### Teachers/Parents/Auditors
- Mobile apps (future)
- SMS interfaces (future)
- Web forms (future)

---

## 🔐 Security & Trust Mechanisms

1. **Multi-layer Verification**: 4 independent data sources
2. **Blockchain Immutability**: All verification data hashed on-chain
3. **Smart Contract Automation**: No manual intervention needed
4. **Escrow Protection**: Funds held until verification
5. **Automatic Refunds**: Failed outcomes trigger refunds
6. **Transparent Metrics**: All data publicly viewable
