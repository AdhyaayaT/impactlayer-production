# Student Tracking System - How It Works

**Date:** March 7, 2024  
**Current Implementation:** Off-chain tracking with manual student IDs

---

## 📊 Current Student Tracking Architecture

### Overview

Student tracking in ImpactLayer uses a **hybrid approach**:
- **Blockchain**: Stores credits (NFTs) but **NOT** linked to specific students
- **Off-chain (Verification Service)**: Tracks students and their attendance records
- **Linking**: Done implicitly through `programId` - all credits in a program share the same student pool

### Data Flow

```
┌─────────────────────────────────────────────────────────┐
│                    BLOCKCHAIN LAYER                     │
│                                                          │
│  Program #0 (Stay-in-School)                            │
│  ├─ Credit #1 (NFT) - No student link                  │
│  ├─ Credit #2 (NFT) - No student link                  │
│  └─ Credit #100 (NFT) - No student link                 │
│                                                          │
│  Note: Credits are generic, not tied to specific        │
│        students until verification                      │
└─────────────────────────────────────────────────────────┘
                        │
                        │ Linked via programId
                        ▼
┌─────────────────────────────────────────────────────────┐
│              VERIFICATION SERVICE (Off-chain)           │
│                                                          │
│  Program #0 Attendance Records:                         │
│  ├─ studentId: "STU-001"                               │
│  │  └─ Records: [2024-01-15: present, ...]             │
│  ├─ studentId: "STU-002"                               │
│  │  └─ Records: [2024-01-15: present, ...]             │
│  └─ studentId: "STU-100"                               │
│     └─ Records: [2024-01-15: present, ...]             │
│                                                          │
│  Progress Calculation:                                  │
│  - Aggregates records by studentId                     │
│  - Calculates attendance percentage                    │
│  - Determines which students meet threshold            │
└─────────────────────────────────────────────────────────┘
                        │
                        │ At verification time
                        ▼
┌─────────────────────────────────────────────────────────┐
│              VERIFICATION & PAYMENT                      │
│                                                          │
│  Oracle aggregates attendance data:                    │
│  - 92 students meet 90% threshold                      │
│  - 8 students below threshold                          │
│                                                          │
│  Result:                                                │
│  - 92 credits verified → Payment released              │
│  - 8 credits failed → Refund issued                    │
│                                                          │
│  Note: Which specific credits = which students          │
│        is determined at verification time              │
└─────────────────────────────────────────────────────────┘
```

---

## 🔍 How Student Tracking Works

### 1. Student Identification

**Current Method: Manual String ID**

- Teachers manually enter a `studentId` when recording attendance
- Format: Free-form string (e.g., "STU-001", "GIRL-042", "NEPAL-2024-001")
- **No validation** - Teachers can use any format
- **No uniqueness check** - Same ID can be used across programs

**Example:**
```typescript
// Teacher enters in form:
studentId: "STU-001"
programId: 0
attendanceRecords: [
  { date: "2024-01-15", present: true },
  { date: "2024-01-16", present: true },
  { date: "2024-01-17", present: false }
]
```

### 2. Attendance Recording

**Flow:**
1. Teacher connects wallet
2. Navigates to `/verification/attendance`
3. Selects program from dropdown
4. Enters student ID (manual text input)
5. Adds attendance records (date, present/absent, notes)
6. Submits to verification service

**Storage:**
```javascript
// Stored in verification-service (in-memory, or database)
{
  id: "1234567890",
  studentId: "STU-001",
  programId: 0,
  records: [
    { date: "2024-01-15", present: true, notes: "" },
    { date: "2024-01-16", present: true, notes: "" },
    { date: "2024-01-17", present: false, notes: "Sick" }
  ],
  submittedAt: "2024-01-17T10:30:00Z"
}
```

### 3. Credit-to-Student Relationship

**Current Limitation: No Direct Link**

- Credits (NFTs) are issued **without** student assignment
- Example: Issue 100 credits → 100 generic NFTs created
- **No blockchain record** of which credit belongs to which student
- Relationship is **implicit** through program membership

**Why This Design?**
- Credits are fungible within a program (any 90%+ student can verify any credit)
- Allows flexibility - credits can be verified by any qualifying student
- Simplifies credit issuance (don't need to know students upfront)

**Trade-off:**
- ✅ Flexible - credits not locked to specific students
- ❌ Less precise - can't track individual credit-to-student mapping
- ❌ Verification aggregates all students, then verifies credits

### 4. Progress Tracking

**How Progress Dashboard Works:**

1. **Fetch Attendance Data:**
   ```typescript
   GET /api/attendance/program/0
   // Returns all attendance submissions for program 0
   ```

2. **Aggregate by Student:**
   ```typescript
   // Group all records by studentId
   studentMap = {
     "STU-001": { total: 30, present: 28, lastDate: "2024-02-15" },
     "STU-002": { total: 30, present: 27, lastDate: "2024-02-15" },
     // ...
   }
   ```

3. **Calculate Percentages:**
   ```typescript
   attendancePercent = (presentDays / totalDays) * 100
   // STU-001: 28/30 = 93.33% ✅ On Track
   // STU-002: 27/30 = 90.00% ✅ On Track
   ```

4. **Determine Status:**
   ```typescript
   if (attendancePercent >= threshold) → "on-track"
   else if (attendancePercent >= threshold - 5) → "at-risk"
   else → "below-threshold"
   ```

5. **Display Statistics:**
   - Total students tracked
   - How many meet threshold (e.g., "92 out of 100")
   - Individual student progress

### 5. Verification Process

**Current Flow:**

1. **Oracle Aggregates Data:**
   - Fetches all attendance records for program
   - Groups by studentId
   - Calculates attendance percentage per student
   - Counts how many students meet threshold

2. **Credit Verification:**
   - If 92 students meet 90% threshold:
     - Verify 92 credits (any 92 credits from the program)
     - Release payment for 92 credits
   - If 8 students below threshold:
     - Mark 8 credits as failed
     - Refund 8 credits

3. **No Specific Mapping:**
   - Doesn't matter which specific credit = which specific student
   - As long as 92 students qualify, 92 credits verify
   - Credits are treated as a pool

---

## 📋 Current Implementation Details

### Student ID Format

**No Standard Format** - Teachers can use any string:
- `"STU-001"` ✅
- `"GIRL-042"` ✅
- `"NEPAL-2024-001"` ✅
- `"Student Name"` ✅ (not recommended, but works)

**Best Practice:**
- Use consistent format (e.g., "STU-XXX")
- Include program identifier if needed
- Keep it short and memorable

### Data Storage

**Verification Service (Off-chain):**
```javascript
// In-memory storage (resets on restart)
const attendanceRecords = [
  {
    id: "timestamp",
    studentId: "STU-001",
    programId: 0,
    records: [...],
    submittedAt: "ISO timestamp"
  },
  // ...
]
```

**Blockchain (On-chain):**
```solidity
// No student data stored on-chain
struct CreditInfo {
    uint256 programId;      // Links to program
    string programName;     // Program name
    string location;        // Program location
    uint256 price;          // Credit price
    CreditStatus status;    // Issued/Purchased/Verified/Failed
    // NO studentId field
}
```

### API Endpoints

**Get Attendance by Student:**
```bash
GET /api/attendance/student/STU-001
# Returns all attendance records for student "STU-001"
```

**Get Attendance by Program:**
```bash
GET /api/attendance/program/0
# Returns all attendance records for program 0
# Used by progress dashboard
```

**Submit Attendance:**
```bash
POST /api/attendance/submit
{
  "studentId": "STU-001",
  "programId": 0,
  "attendanceRecords": [
    { "date": "2024-01-15", "present": true, "notes": "" }
  ]
}
```

---

## ⚠️ Current Limitations

### 1. No Credit-to-Student Mapping

**Problem:**
- Can't say "Credit #42 belongs to Student STU-001"
- Credits are generic until verification

**Impact:**
- Less precise tracking
- Can't track individual credit status
- Verification is aggregate-based

### 2. No Student Validation

**Problem:**
- No check if student ID exists
- No check if student is enrolled in program
- Teachers can enter any string

**Impact:**
- Potential for typos or duplicate IDs
- No way to verify student enrollment

### 3. No Student Enrollment System

**Problem:**
- No way to register students in a program
- No student roster or enrollment list
- Teachers just enter IDs when recording

**Impact:**
- Can't validate student exists
- Can't prevent duplicate entries
- Can't track student enrollment status

### 4. Off-chain Storage Only

**Problem:**
- All student data in verification service (in-memory)
- Resets when service restarts
- Not persisted to blockchain

**Impact:**
- Data loss on service restart
- No immutable record of attendance
- Can't verify historical data on-chain

---

## 🔧 Potential Improvements

### Option 1: Link Credits to Students at Issuance

**How:**
- When issuing credits, assign each credit to a specific student
- Store `studentId` in `CreditInfo` struct
- Track credit-to-student mapping on-chain

**Pros:**
- Precise tracking
- Can verify individual credits
- Immutable student assignment

**Cons:**
- Need to know students upfront
- Less flexible
- Requires student enrollment system

### Option 2: Student Enrollment System

**How:**
- Add student enrollment to program creation
- Store student roster on-chain or in service
- Validate student IDs when recording attendance

**Pros:**
- Prevents typos
- Validates student enrollment
- Better data integrity

**Cons:**
- More complex
- Requires enrollment management UI
- Need to handle student additions/removals

### Option 3: Hybrid Approach (Recommended)

**How:**
- Keep current flexible system
- Add optional student enrollment
- Allow linking credits to students at verification time
- Store verification mapping on-chain

**Pros:**
- Flexible for different use cases
- Can be precise when needed
- Backward compatible

**Cons:**
- More complex implementation
- Requires careful design

---

## 📊 Example: Scenario 1 Tracking

### Setup
1. **Create Program:**
   - Program ID: 0
   - Name: "Stay-in-School Program"
   - Total Credits: 100

2. **Issue Credits:**
   - Issue 100 credits (tokens #1-100)
   - No student assignment yet

3. **Enroll Students (Manual):**
   - Teacher creates list: STU-001 through STU-100
   - (Currently done manually, no system)

### Daily Operations

**Day 1:**
```
Teacher records attendance:
- STU-001: Present
- STU-002: Present
- STU-003: Absent
...
- STU-100: Present

Stored in verification service:
{
  studentId: "STU-001",
  programId: 0,
  records: [{ date: "2024-01-15", present: true }]
}
```

**Day 2-90:**
- Repeat daily attendance recording
- All records stored by studentId

### Progress Tracking

**Mid-Semester Check:**
```
Progress Dashboard shows:
- Total Students: 100
- On Track (≥90%): 92 students
- At Risk (85-89%): 5 students
- Below Threshold (<85%): 3 students

Individual tracking:
- STU-001: 85/90 days = 94.4% ✅ On Track
- STU-002: 81/90 days = 90.0% ✅ On Track
- STU-003: 80/90 days = 88.9% ⚠️ At Risk
```

### Verification

**End of Semester:**
```
Oracle aggregates:
- 92 students meet 90% threshold
- 8 students below threshold

Verification:
- Verify 92 credits (any 92 from pool)
- Mark 8 credits as failed
- Release $4,600 to school
- Refund $400 to donor
```

---

## 🎯 Summary

### Current System

**Student Tracking:**
- ✅ Off-chain in verification service
- ✅ Manual student ID entry
- ✅ Aggregated by studentId
- ✅ Progress calculated from attendance records

**Credit Tracking:**
- ✅ On-chain as NFTs
- ✅ Linked to program (not students)
- ✅ Generic until verification
- ✅ Verified as a pool

**Relationship:**
- ⚠️ **Implicit** - Credits and students linked via programId
- ⚠️ **No direct mapping** - Can't say which credit = which student
- ⚠️ **Aggregate verification** - Verifies credits based on student pool performance

### Strengths
- Simple and flexible
- Works for aggregate outcome tracking
- No need to know students upfront
- Easy to add/remove students

### Weaknesses
- No precise credit-to-student mapping
- No student validation
- Off-chain data can be lost
- No enrollment system

### Recommendation

For **Scenario 1 (Stay-in-School)**, the current system works because:
- Outcome is aggregate (92 out of 100 girls)
- Credits are fungible (any qualifying student can verify any credit)
- Focus is on program-level success, not individual credit tracking

For **future scenarios** that need precise tracking, consider:
- Adding student enrollment system
- Linking credits to students at issuance
- Storing student data on-chain (or in database)

---

**Document Version:** 1.0  
**Last Updated:** March 7, 2024
