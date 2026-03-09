# Student Identifier System - Design Document

## Problem Statement

**Current Issue:**
- Credits are issued without student assignment
- Teachers manually enter student IDs (no validation)
- No link between credits and students
- No way to verify which credit belongs to which student

**Requirement:**
- Anonymous student identifiers (privacy protection)
- Credits must be linked to specific students at issuance
- Teachers need to know which ID = which student (off-chain mapping)
- Attendance recording must use assigned IDs
- Verification must track individual credit-to-student outcomes

## Proposed Solution

### 1. Anonymous Student Identifier

**Format:** `{programId}-{hash}` or `{programId}-{sequential}`

**Example:**
- Program 0, Student 1: `PROG-0-STU-001`
- Program 0, Student 2: `PROG-0-STU-002`
- Or: `0xabc123...` (hash-based for anonymity)

**Properties:**
- Unique per program
- Anonymous (no PII)
- Verifiable (can check if ID exists)
- Sequential or hash-based

### 2. Credit-to-Student Linking

**At Credit Issuance:**
- When issuing credits, assign each credit to a student ID
- Store mapping: `tokenId → studentId` on-chain
- Store mapping: `studentId → tokenId` for reverse lookup

**Blockchain Storage:**
```solidity
mapping(uint256 => string) public creditToStudent; // tokenId => studentId
mapping(string => uint256) public studentToCredit; // studentId => tokenId
mapping(uint256 => string[]) public programStudents; // programId => studentIds[]
```

### 3. Student Enrollment System

**Process:**
1. Program Manager enrolls students (creates anonymous IDs)
2. System generates IDs and stores mapping
3. Credits issued with student assignment
4. Teachers receive student roster (off-chain, secure)
5. Attendance recorded using assigned IDs

**Off-chain Mapping (Secure/Private):**
```
studentId: "PROG-0-STU-001" → Real Student: "Girl A" (stored securely, not on blockchain)
studentId: "PROG-0-STU-002" → Real Student: "Girl B"
```

### 4. Attendance Recording

**Updated Flow:**
1. Teacher selects program
2. System shows enrolled student IDs (from roster)
3. Teacher selects student ID (dropdown, not free text)
4. Records attendance for that ID
5. System validates ID exists in program

## Implementation Plan

### Phase 1: Add Student Identifier to Credits
- Add `studentId` field to `CreditInfo` struct
- Update `issueCredits()` to accept student IDs
- Store credit-to-student mapping

### Phase 2: Student Enrollment System
- Create enrollment interface for Program Managers
- Generate anonymous IDs
- Store enrollment data (off-chain for privacy)
- Validate student IDs when recording attendance

### Phase 3: Update Attendance Recording
- Replace free-text input with dropdown of enrolled students
- Validate student ID exists
- Link attendance to specific credit via student ID

### Phase 4: Update Verification
- Verify individual credits based on their assigned student
- Track which specific credits verify/fail
- Show per-credit status
