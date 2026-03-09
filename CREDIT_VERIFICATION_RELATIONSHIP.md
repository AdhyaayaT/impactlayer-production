# Credit-to-Verification Relationship

## How Credits Relate to Verification Submissions

### Key Concept: **1 Credit = 1 Student = 1 NFT Token**

When credits are issued, each credit is linked to a **specific student ID**. This means:

- **10 credits issued = 10 different students**
- **Each student gets exactly 1 credit (1 NFT token)**
- **Each credit has a unique `tokenId` and is linked to one `studentId`**

## Data Model

### On-Chain (Smart Contract)

```solidity
// Each credit is an NFT with:
struct CreditInfo {
    uint256 programId;
    string studentId;  // ← Links credit to a specific student
    // ... other fields
}

// Mapping: programId => studentId => tokenId
mapping(uint256 => mapping(string => uint256)) public programStudentToCredit;
```

**Example:**
- Program ID: 0
- Student "PROG-0-STU-001" → Token ID: 1
- Student "PROG-0-STU-002" → Token ID: 2
- Student "PROG-0-STU-003" → Token ID: 3
- ... (10 students = 10 tokens)

### Off-Chain (Verification Service)

Verification submissions are stored by `studentId`:

```javascript
// Attendance records
{
  studentId: "PROG-0-STU-001",
  programId: 0,
  records: [...]
}

// Parent confirmations
{
  studentId: "PROG-0-STU-001",
  programId: 0,
  confirmed: true
}

// Audit reports
{
  programId: 0,  // ← Covers ALL students in the program
  report: "..."
}
```

## Verification Submission Types

### 1. **Attendance Recording (Teacher)**
- **Scope**: Per student
- **Submission**: `POST /api/attendance/submit`
- **Parameters**: `studentId`, `programId`, `attendanceRecords[]`
- **For 10 credits**: You need **10 attendance submissions** (one per student)

**Example:**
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

### 2. **Parent Confirmation**
- **Scope**: Per student
- **Submission**: `POST /api/attendance/parent-confirm`
- **Parameters**: `studentId`, `programId`, `confirmed`
- **For 10 credits**: You need **10 parent confirmations** (one per student)

**Example:**
```json
{
  "studentId": "PROG-0-STU-001",
  "programId": 0,
  "confirmed": true
}
```

### 3. **Audit Report (Auditor)**
- **Scope**: Per program (covers all students)
- **Submission**: `POST /api/attendance/audit`
- **Parameters**: `programId`, `report`, `findings`
- **For 10 credits**: You need **1 audit report** (covers all 10 students in the program)

**Example:**
```json
{
  "programId": 0,
  "report": "Audit completed for all students",
  "findings": "All records verified"
}
```

## Complete Example: 10 Credits Issued

### Scenario
- Program ID: 0 ("Rural Education Program")
- 10 credits issued
- 10 students enrolled: `PROG-0-STU-001` through `PROG-0-STU-010`

### Credit Issuance
```
Token ID 1 → Student: PROG-0-STU-001
Token ID 2 → Student: PROG-0-STU-002
Token ID 3 → Student: PROG-0-STU-003
...
Token ID 10 → Student: PROG-0-STU-010
```

### Verification Submissions Required

#### Attendance (Teacher)
- **10 submissions** (one per student)
- Each submission records daily attendance for that specific student

#### Parent Confirmation
- **10 confirmations** (one per student)
- Each parent confirms their child's attendance

#### Audit Report (Auditor)
- **1 report** (covers all 10 students)
- Auditor reviews the entire program and submits one report

### Verification Dashboard

When viewing a credit (e.g., Token ID 1):
1. System fetches `creditInfo[1]` → Gets `studentId = "PROG-0-STU-001"`
2. System queries verification service by `studentId`:
   - Attendance records for `PROG-0-STU-001`
   - Parent confirmation for `PROG-0-STU-001`
   - Audit report for `programId = 0` (shared across all credits)

## Important Notes

### ✅ Correct Understanding
- Each credit represents **one student's outcome**
- Verification is **per student** (attendance, parent confirmation)
- Audit is **per program** (covers all students)
- To verify 10 credits, you need:
  - 10 attendance submissions
  - 10 parent confirmations
  - 1 audit report

### ❌ Common Misconception
- **NOT**: 1 attendance submission covers all 10 credits
- **NOT**: All 10 credits share the same verification data
- **NOT**: Verification is done at the credit level (it's at the student level)

## Current Implementation Status

### ✅ Working
- Credits are correctly linked to `studentId` on-chain
- Attendance submissions are stored per `studentId`
- Parent confirmations are stored per `studentId`
- Audit reports are stored per `programId`

### ⚠️ Potential Improvements
1. **Batch Attendance Submission**: Allow teachers to submit attendance for multiple students at once
2. **Bulk Parent Confirmation**: Allow parents to confirm multiple children at once
3. **Credit-Level Verification Aggregation**: Show verification status aggregated per credit on the dashboard

## Testing the Relationship

To test with 10 credits:

1. **Issue 10 credits** with 10 different student IDs:
   ```javascript
   issueCredits(programId, [
     "PROG-0-STU-001",
     "PROG-0-STU-002",
     ...
     "PROG-0-STU-010"
   ])
   ```

2. **Submit attendance** for each student (10 submissions)

3. **Submit parent confirmations** for each student (10 confirmations)

4. **Submit audit report** for the program (1 report)

5. **Check verification dashboard** for any credit - it should show:
   - Attendance data for that credit's student
   - Parent confirmation for that credit's student
   - Audit report for the program
